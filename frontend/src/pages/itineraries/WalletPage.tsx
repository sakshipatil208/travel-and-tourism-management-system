import React, { useEffect, useState } from 'react'
import { Wallet, FileText, Download, Plus, Trash2, PhoneCall, ShieldCheck } from 'lucide-react'
import api from '../../api/client'
import { StatusBadge } from '../../components/ui/Common'
import { useCurrency } from '../../context/CurrencyContext'
import type { Booking } from '../../types'

export default function WalletPage() {
  const { format } = useCurrency()
  const [docs, setDocs] = useState<any[]>([])
  const [bookings, setBookings] = useState<Booking[]>([])
  const [countries, setCountries] = useState<any[]>([])
  const [form, setForm] = useState({ docType: 'PASSPORT', title: '', referenceNumber: '', issuingCountry: 'India', expiryDate: '2031-08-15', status: 'VALID' })

  const load = async () => {
    const [d, b, c] = await Promise.all([api.get('/wallet/documents'), api.get('/bookings'), api.get('/geo/countries')])
    setDocs(d.data)
    setBookings(b.data)
    setCountries(c.data.filter((x: any) => ['IN', 'FR', 'JP', 'CH', 'AE', 'US', 'GB', 'SG'].includes(x.iso2)))
  }

  useEffect(() => { load() }, [])

  const addDoc = async (e: React.FormEvent) => {
    e.preventDefault()
    await api.post('/wallet/documents', form)
    setForm({ ...form, title: '', referenceNumber: '' })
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
        <h1 className="text-2xl font-extrabold text-navy-900 dark:text-white flex items-center gap-2">
          <Wallet className="h-6 w-6 text-turquoise-500" /> Digital Travel Wallet &amp; Emergency Hub
        </h1>
        <p className="text-sm text-slate-500">Store passports, visas &amp; insurance checklists, download booking PDF vouchers, and keep emergency contacts handy.</p>
      </div>

      {/* Add Document */}
      <form onSubmit={addDoc} className="vq-card p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
        <select className="vq-input text-xs" value={form.docType} onChange={(e) => setForm({ ...form, docType: e.target.value })}>
          {['PASSPORT', 'VISA', 'INSURANCE', 'TICKET', 'VOUCHER', 'ID_CARD', 'VACCINATION'].map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <input required placeholder="Document title" className="vq-input text-xs lg:col-span-2" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        <input placeholder="Reference #" className="vq-input text-xs font-mono" value={form.referenceNumber} onChange={(e) => setForm({ ...form, referenceNumber: e.target.value })} />
        <input type="date" className="vq-input text-xs" value={form.expiryDate} onChange={(e) => setForm({ ...form, expiryDate: e.target.value })} />
        <button type="submit" className="vq-btn-primary text-xs"><Plus className="h-3.5 w-3.5" /> Add Document</button>
      </form>

      {/* Documents Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {docs.map((d) => (
          <div key={d.id} className="vq-card p-5 relative overflow-hidden">
            <div className="flex justify-between items-start">
              <div className="flex items-center gap-2">
                <div className="h-10 w-10 rounded-xl bg-ocean-600/10 text-ocean-600 dark:text-turquoise-400 flex items-center justify-center">
                  <FileText className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{d.docType}</p>
                  <h3 className="font-bold text-sm text-navy-900 dark:text-white">{d.title}</h3>
                </div>
              </div>
              <StatusBadge status={d.status} />
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
              <div>
                <p className="font-mono font-semibold text-navy-900 dark:text-white">{d.referenceNumber || '—'}</p>
                <p className="text-[11px] text-slate-500">Expires: {d.expiryDate || 'N/A'}</p>
              </div>
              <button onClick={async () => { await api.delete(`/wallet/documents/${d.id}`); load() }} className="text-slate-400 hover:text-rose-500">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Digital Booking Vouchers */}
      <div className="vq-card p-5">
        <h3 className="font-bold text-navy-900 dark:text-white mb-3 flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-emerald-500" /> Verified Digital Vouchers ({bookings.length})
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {bookings.slice(0, 6).map((b) => (
            <div key={b.id} className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-mono text-xs font-bold text-ocean-600 dark:text-turquoise-400">{b.voucherCode} · {b.bookingRef}</p>
                <p className="font-semibold text-sm truncate text-navy-900 dark:text-white">{b.itemTitle}</p>
                <p className="text-[11px] text-slate-500">{b.startDate} · {format(b.totalAmountUsd)} · {b.providerMode}</p>
              </div>
              <button onClick={() => downloadVoucher(b)} className="vq-btn-secondary text-xs shrink-0"><Download className="h-3.5 w-3.5" /> PDF</button>
            </div>
          ))}
        </div>
      </div>

      {/* Emergency Travel Assistance Directory */}
      <div className="vq-card p-5">
        <h3 className="font-bold text-navy-900 dark:text-white mb-3 flex items-center gap-2">
          <PhoneCall className="h-4 w-4 text-rose-500" /> Emergency Travel Assistance Numbers
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {countries.map((c) => (
            <div key={c.iso2} className="rounded-xl bg-slate-50 dark:bg-navy-800/70 p-3 border border-slate-200/70 dark:border-slate-700/70">
              <p className="font-bold text-navy-900 dark:text-white">{c.name} ({c.iso2})</p>
              <p className="text-slate-600 dark:text-slate-300 mt-1">Police: <strong className="font-mono">{c.emergencyPolice}</strong> · Med: <strong className="font-mono">{c.emergencyAmbulance}</strong> · Fire: <strong className="font-mono">{c.emergencyFire}</strong></p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
