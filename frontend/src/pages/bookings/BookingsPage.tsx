import React, { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CalendarCheck, Download, XCircle, Info, Plane, Building2, Briefcase, Car, Compass } from 'lucide-react'
import api from '../../api/client'
import { useCurrency } from '../../context/CurrencyContext'
import { StatusBadge } from '../../components/ui/Common'
import type { Booking, Destination, Hotel, Tour, TravelPackage } from '../../types'

export default function BookingsPage() {
  const { format } = useCurrency()
  const [params] = useSearchParams()
  const [bookings, setBookings] = useState<Booking[]>([])
  const [destinations, setDestinations] = useState<Destination[]>([])
  const [packages, setPackages] = useState<TravelPackage[]>([])
  const [hotels, setHotels] = useState<Hotel[]>([])
  const [tours, setTours] = useState<Tour[]>([])
  const [msg, setMsg] = useState('')

  const [form, setForm] = useState({
    bookingType: 'PACKAGE',
    destinationId: params.get('destinationId') || '',
    packageId: '',
    hotelId: '',
    tourId: '',
    startDate: '2027-02-10',
    endDate: '2027-02-15',
    travelersCount: 2,
    promoCode: '',
    specialRequests: '',
  })

  const load = async () => {
    const [b, d, p, h, t] = await Promise.all([
      api.get('/bookings'), api.get('/destinations'), api.get('/packages'), api.get('/hotels'), api.get('/tours'),
    ])
    setBookings(b.data)
    setDestinations(d.data)
    setPackages(p.data)
    setHotels(h.data)
    setTours(t.data)
    if (!form.destinationId && d.data.length) {
      setForm((f) => ({ ...f, destinationId: String(d.data[0].id) }))
    }
  }

  useEffect(() => { load() }, [])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const payload: any = {
      bookingType: form.bookingType,
      destinationId: Number(form.destinationId),
      startDate: form.startDate,
      endDate: form.endDate,
      travelersCount: Number(form.travelersCount),
      promoCode: form.promoCode || undefined,
      specialRequests: form.specialRequests || undefined,
    }
    if (form.bookingType === 'PACKAGE' && form.packageId) payload.packageId = Number(form.packageId)
    if (form.bookingType === 'HOTEL' && form.hotelId) payload.hotelId = Number(form.hotelId)
    if (form.bookingType === 'TOUR' && form.tourId) payload.tourId = Number(form.tourId)
    const { data } = await api.post('/bookings', payload)
    setMsg(`Booking ${data.bookingRef} confirmed (${data.providerMode}). Voucher ${data.voucherCode} generated!`)
    load()
  }

  const cancel = async (id: number) => {
    const { data } = await api.post(`/bookings/${id}/cancel`, { reason: 'User cancelled via Bookings hub' })
    setMsg(`Booking ${data.bookingRef} cancelled. 90% refund queued: ${format(data.refundAmountUsd)}.`)
    load()
  }

  const downloadVoucher = async (b: Booking) => {
    const res = await api.get(`/bookings/${b.id}/voucher.pdf`, { responseType: 'blob' })
    const url = URL.createObjectURL(res.data)
    const a = document.createElement('a')
    a.href = url
    a.download = `VoyageIQ-Voucher-${b.bookingRef}.pdf`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-navy-900 dark:text-white">Advanced Booking &amp; Reservations Hub</h1>
        <p className="text-sm text-slate-500">Reserve domestic &amp; international packages, hotels, tours, flights, or car rentals with PDF vouchers &amp; refund tracking.</p>
      </div>

      {/* Honest sandbox disclosure */}
      <div className="rounded-xl bg-amber-50 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800 px-4 py-3 text-xs text-amber-800 dark:text-amber-200 flex items-start gap-2.5">
        <Info className="h-4 w-4 shrink-0 mt-0.5" />
        <span>
          <strong>Sandbox Provider Notice:</strong> External airline GDS &amp; live Stripe credentials are not connected. Reservations created here are labeled <code className="font-mono font-bold">SANDBOX_DEMO</code> with simulated payments and downloadable vouchers—never charging real cards or pretending to issue live airline PNRs.
        </span>
      </div>

      {msg && (
        <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-4 py-2.5 text-xs font-semibold text-emerald-800 dark:text-emerald-200 flex justify-between">
          <span>{msg}</span>
          <button onClick={() => setMsg('')}>×</button>
        </div>
      )}

      {/* New Booking Form */}
      <form onSubmit={submit} className="vq-card p-5 space-y-4">
        <h3 className="font-bold text-navy-900 dark:text-white flex items-center gap-2"><CalendarCheck className="h-4 w-4 text-ocean-600" /> Create New Reservation</h3>
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'PACKAGE', icon: Briefcase, label: 'Tour Package' },
            { id: 'HOTEL', icon: Building2, label: 'Hotel Stay' },
            { id: 'TOUR', icon: Compass, label: 'Guided Tour' },
            { id: 'FLIGHT', icon: Plane, label: 'Flight Reservation' },
            { id: 'CAR_RENTAL', icon: Car, label: 'Car Rental' },
          ].map((t) => (
            <button
              type="button"
              key={t.id}
              onClick={() => setForm({ ...form, bookingType: t.id })}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition border ${form.bookingType === t.id ? 'bg-navy-900 text-white border-navy-900' : 'bg-slate-50 dark:bg-navy-800 border-slate-200 dark:border-slate-700'}`}
            >
              <t.icon className="h-3.5 w-3.5" /> {t.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="block text-[11px] font-semibold mb-1">Destination</label>
            <select required className="vq-input" value={form.destinationId} onChange={(e) => setForm({ ...form, destinationId: e.target.value })}>
              {destinations.map((d) => <option key={d.id} value={d.id}>{d.name} ({d.countryName})</option>)}
            </select>
          </div>
          {form.bookingType === 'PACKAGE' && (
            <div>
              <label className="block text-[11px] font-semibold mb-1">Package</label>
              <select className="vq-input" value={form.packageId} onChange={(e) => setForm({ ...form, packageId: e.target.value })}>
                <option value="">Custom destination estimate</option>
                {packages.map((p) => <option key={p.id} value={p.id}>{p.title} ({format(p.priceUsd)})</option>)}
              </select>
            </div>
          )}
          {form.bookingType === 'HOTEL' && (
            <div>
              <label className="block text-[11px] font-semibold mb-1">Hotel Property</label>
              <select className="vq-input" value={form.hotelId} onChange={(e) => setForm({ ...form, hotelId: e.target.value })}>
                <option value="">Standard partner estimate</option>
                {hotels.map((h) => <option key={h.id} value={h.id}>{h.name} ({format(h.pricePerNightUsd)}/nt)</option>)}
              </select>
            </div>
          )}
          {form.bookingType === 'TOUR' && (
            <div>
              <label className="block text-[11px] font-semibold mb-1">Guided Tour</label>
              <select className="vq-input" value={form.tourId} onChange={(e) => setForm({ ...form, tourId: e.target.value })}>
                <option value="">Custom local activity</option>
                {tours.map((t) => <option key={t.id} value={t.id}>{t.title} ({format(t.priceUsd)})</option>)}
              </select>
            </div>
          )}
          <div>
            <label className="block text-[11px] font-semibold mb-1">Start Date</label>
            <input type="date" className="vq-input" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
          </div>
          <div>
            <label className="block text-[11px] font-semibold mb-1">End Date</label>
            <input type="date" className="vq-input" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
          </div>
          <div>
            <label className="block text-[11px] font-semibold mb-1">Travelers</label>
            <input type="number" min={1} max={16} className="vq-input" value={form.travelersCount} onChange={(e) => setForm({ ...form, travelersCount: Number(e.target.value) })} />
          </div>
          <div>
            <label className="block text-[11px] font-semibold mb-1">Promo Code (try VOYAGE15)</label>
            <input className="vq-input uppercase font-mono" placeholder="VOYAGE15" value={form.promoCode} onChange={(e) => setForm({ ...form, promoCode: e.target.value })} />
          </div>
          <div className="md:col-span-2 flex items-end">
            <button type="submit" className="vq-btn-primary w-full sm:w-auto">Confirm Sandbox Reservation</button>
          </div>
        </div>
      </form>

      {/* Bookings Table */}
      <div className="vq-card p-5">
        <h3 className="font-bold text-navy-900 dark:text-white mb-4">Booking History &amp; Digital Vouchers ({bookings.length})</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase text-slate-500 border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th className="py-2.5 pr-3">Reference</th>
                <th className="py-2.5 pr-3">Reservation</th>
                <th className="py-2.5 pr-3">Dates</th>
                <th className="py-2.5 pr-3">Total</th>
                <th className="py-2.5 pr-3">Status</th>
                <th className="py-2.5 pr-3">Mode</th>
                <th className="py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {bookings.map((b) => (
                <tr key={b.id} className="hover:bg-slate-50/70 dark:hover:bg-navy-800/40">
                  <td className="py-3 pr-3 font-mono text-xs font-bold text-ocean-600 dark:text-turquoise-400">
                    {b.bookingRef}
                    <p className="text-[10px] text-slate-400 font-normal">{b.voucherCode}</p>
                  </td>
                  <td className="py-3 pr-3">
                    <p className="font-semibold text-navy-900 dark:text-white text-xs">{b.itemTitle}</p>
                    <p className="text-[11px] text-slate-500">{b.destinationName} · {b.bookingType} · {b.travelersCount} pax</p>
                  </td>
                  <td className="py-3 pr-3 text-xs text-slate-500 whitespace-nowrap">{b.startDate} → {b.endDate}</td>
                  <td className="py-3 pr-3 font-bold text-xs">
                    {format(b.totalAmountUsd)}
                    {Number(b.refundAmountUsd || 0) > 0 && <p className="text-[10px] text-emerald-600 font-normal">Refund: {format(b.refundAmountUsd)}</p>}
                  </td>
                  <td className="py-3 pr-3"><StatusBadge status={b.status} /></td>
                  <td className="py-3 pr-3"><StatusBadge status={b.providerMode === 'SANDBOX_DEMO' ? 'SANDBOX' : 'LIVE_CONNECTED'} /></td>
                  <td className="py-3 text-right whitespace-nowrap space-x-2">
                    <button onClick={() => downloadVoucher(b)} className="inline-flex items-center gap-1 text-xs font-semibold text-ocean-600 dark:text-turquoise-400 hover:underline">
                      <Download className="h-3.5 w-3.5" /> PDF
                    </button>
                    {['CONFIRMED', 'PENDING'].includes(b.status) && (
                      <button onClick={() => cancel(b.id)} className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:underline">
                        <XCircle className="h-3.5 w-3.5" /> Cancel
                      </button>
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
