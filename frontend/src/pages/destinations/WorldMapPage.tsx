import React, { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import { MapPin, Layers, ShieldCheck, Leaf, Route as RouteIcon } from 'lucide-react'
import api from '../../api/client'
import { useCurrency } from '../../context/CurrencyContext'
import type { Destination } from '../../types'

const CAT_COLORS: Record<string, string> = {
  HERITAGE: '#D97706', BEACH: '#00B8D9', MOUNTAIN: '#0F52BA', WILDLIFE: '#16A34A',
  RELIGIOUS: '#9333EA', ADVENTURE: '#DC2626', URBAN: '#0B1F3A', ISLAND: '#0891B2',
  CULTURAL: '#E11D48', HIDDEN_GEM: '#14B8A6',
}

export default function WorldMapPage() {
  const { format } = useCurrency()
  const mapEl = useRef<HTMLDivElement>(null)
  const mapRef = useRef<L.Map | null>(null)
  const layerRef = useRef<L.LayerGroup | null>(null)
  const [destinations, setDestinations] = useState<Destination[]>([])
  const [category, setCategory] = useState('')
  const [selected, setSelected] = useState<Destination | null>(null)
  const [routeStops, setRouteStops] = useState<Destination[]>([])

  useEffect(() => {
    api.get<Destination[]>('/destinations').then((r) => setDestinations(r.data))
  }, [])

  useEffect(() => {
    if (!mapEl.current || mapRef.current) return
    const map = L.map(mapEl.current, { center: [22, 20], zoom: 2.5, worldCopyJump: true })
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map)
    layerRef.current = L.layerGroup().addTo(map)
    mapRef.current = map
    return () => { map.remove(); mapRef.current = null }
  }, [])

  useEffect(() => {
    const group = layerRef.current
    if (!group) return
    group.clearLayers()
    const filtered = destinations.filter((d) => !category || d.category === category)
    filtered.forEach((d) => {
      const color = CAT_COLORS[d.category] || '#0F52BA'
      const marker = L.circleMarker([Number(d.latitude), Number(d.longitude)], {
        radius: d.featured ? 9 : 7,
        fillColor: color,
        color: '#ffffff',
        weight: 2,
        opacity: 1,
        fillOpacity: 0.9,
      })
      marker.bindTooltip(`<b>${d.name}</b><br/>${d.countryName} · ${format(d.avgBudgetUsdPerDay)}/day`, { direction: 'top' })
      marker.on('click', () => {
        setSelected(d)
        mapRef.current?.flyTo([Number(d.latitude), Number(d.longitude)], 6, { duration: 0.8 })
      })
      marker.addTo(group)
    })

    if (routeStops.length >= 2) {
      L.polyline(routeStops.map((s) => [Number(s.latitude), Number(s.longitude)]), {
        color: '#00B8D9', weight: 3, dashArray: '8 6',
      }).addTo(group)
    }
  }, [destinations, category, routeStops, format])

  const addStop = (d: Destination) => {
    if (!routeStops.find((s) => s.id === d.id)) setRouteStops([...routeStops, d])
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900 dark:text-white">Interactive Global Destination Map</h1>
          <p className="text-sm text-slate-500">Powered by OpenStreetMap + Leaflet (keyless active). Click any marker to inspect or build a multi-country route.</p>
        </div>
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-ocean-600" />
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="vq-input w-auto text-xs">
            <option value="">All Categories ({destinations.length})</option>
            {Object.keys(CAT_COLORS).map((c) => <option key={c} value={c}>{c.replace('_', ' ')}</option>)}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-9 vq-card p-2">
          <div ref={mapEl} className="h-[580px] w-full rounded-xl" />
        </div>

        <div className="lg:col-span-3 space-y-4">
          {selected ? (
            <div className="vq-card overflow-hidden">
              <img src={selected.imageUrl} alt={selected.name} className="h-36 w-full object-cover" />
              <div className="p-4 space-y-2">
                <span className="vq-badge bg-ocean-600/10 text-ocean-700 dark:text-turquoise-400">{selected.category}</span>
                <h3 className="font-bold text-navy-900 dark:text-white">{selected.name}</h3>
                <p className="text-xs text-slate-500 flex items-center gap-1"><MapPin className="h-3 w-3" /> {selected.city}, {selected.countryName}</p>
                <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-3">{selected.description}</p>
                <div className="flex justify-between text-xs pt-2 border-t border-slate-100 dark:border-slate-800">
                  <span className="flex items-center gap-1"><ShieldCheck className="h-3.5 w-3.5 text-emerald-500" /> {selected.safetyScore}</span>
                  <span className="flex items-center gap-1"><Leaf className="h-3.5 w-3.5 text-teal-500" /> {selected.ecoScore}</span>
                  <span className="font-bold">{format(selected.avgBudgetUsdPerDay)}/d</span>
                </div>
                <button onClick={() => addStop(selected)} className="vq-btn-primary text-xs w-full mt-2">
                  <RouteIcon className="h-3.5 w-3.5" /> Add to Multi-Country Route
                </button>
              </div>
            </div>
          ) : (
            <div className="vq-card p-5 text-center text-xs text-slate-500">
              Select a destination pin on the world map to inspect safety, budget, eco score, and route options.
            </div>
          )}

          <div className="vq-card p-4">
            <div className="flex items-center justify-between mb-2">
              <h4 className="font-bold text-xs uppercase tracking-wider text-navy-900 dark:text-white">Multi-Country Route ({routeStops.length})</h4>
              {routeStops.length > 0 && <button onClick={() => setRouteStops([])} className="text-[11px] text-rose-500 hover:underline">Clear</button>}
            </div>
            {routeStops.length === 0 ? (
              <p className="text-xs text-slate-500">Add 2+ pins to draw a connected multi-country itinerary line.</p>
            ) : (
              <ol className="space-y-1.5 text-xs">
                {routeStops.map((s, i) => (
                  <li key={s.id} className="flex items-center gap-2">
                    <span className="h-5 w-5 rounded-full bg-ocean-600 text-white text-[10px] font-bold flex items-center justify-center">{i + 1}</span>
                    <span className="truncate font-medium">{s.name}</span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
