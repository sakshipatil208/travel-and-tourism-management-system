import React, { useEffect, useState } from 'react'
import { Activity, RefreshCw, Info, Clock } from 'lucide-react'
import api from '../../api/client'
import { useAuth } from '../../context/AuthContext'
import { StatusBadge } from '../../components/ui/Common'

export default function IntegrationsPage() {
  const { user } = useAuth()
  const [items, setItems] = useState<any[]>([])
  const [logs, setLogs] = useState<any[]>([])
  const [msg, setMsg] = useState('')

  const load = async () => {
    const res = await api.get('/integrations/status')
    setItems(res.data)
    if (user?.role === 'ROLE_SUPER_ADMIN') {
      const l = await api.get('/admin/sync-logs')
      setLogs(l.data)
    }
  }

  useEffect(() => { load() }, [user])

  const trigger = async (job: string) => {
    setMsg(`Running ${job}...`)
    const { data } = await api.post(`/admin/sync/${job}`)
    setMsg(`${data.integration}: ${data.status} — ${data.message}`)
    load()
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900 dark:text-white flex items-center gap-2">
            <Activity className="h-6 w-6 text-turquoise-500" /> External Integrations &amp; Automation Monitor
          </h1>
          <p className="text-sm text-slate-500">Honest live connection status, timestamps &amp; fallback behavior. Never displays fabricated live feeds.</p>
        </div>
        {user?.role === 'ROLE_SUPER_ADMIN' && (
          <div className="flex flex-wrap gap-2">
            <button onClick={() => trigger('weather')} className="vq-btn-secondary text-xs"><RefreshCw className="h-3.5 w-3.5" /> Sync Weather</button>
            <button onClick={() => trigger('currency')} className="vq-btn-secondary text-xs"><RefreshCw className="h-3.5 w-3.5" /> Sync FX</button>
            <button onClick={() => trigger('offers')} className="vq-btn-secondary text-xs"><RefreshCw className="h-3.5 w-3.5" /> Expire Offers</button>
            <button onClick={() => trigger('insights')} className="vq-btn-primary text-xs"><RefreshCw className="h-3.5 w-3.5" /> Scan AI Insights</button>
          </div>
        )}
      </div>

      {msg && (
        <div className="rounded-xl bg-ocean-600/10 border border-ocean-500/30 px-4 py-2.5 text-xs font-semibold flex justify-between">
          <span>{msg}</span>
          <button onClick={() => setMsg('')}>×</button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map((it) => (
          <div key={it.key} className="vq-card p-5 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-bold text-sm text-navy-900 dark:text-white">{it.name}</h3>
              <StatusBadge status={it.status} />
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300">{it.description}</p>
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 space-y-1">
              <p><strong>Provider:</strong> {it.provider}</p>
              <p className="flex items-center gap-1"><Clock className="h-3 w-3" /> Last Sync: {it.lastSyncedAt ? new Date(it.lastSyncedAt).toLocaleString() : 'Never run'}</p>
              <p className="flex items-start gap-1"><Info className="h-3 w-3 mt-0.5 shrink-0" /> {it.lastSyncMessage}</p>
            </div>
          </div>
        ))}
      </div>

      {logs.length > 0 && (
        <div className="vq-card p-5">
          <h3 className="font-bold text-navy-900 dark:text-white mb-3">Scheduled Sync Execution History</h3>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs max-h-80 overflow-y-auto">
            {logs.map((l) => (
              <div key={l.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-mono font-bold mr-2">{l.integrationName}</span>
                  <StatusBadge status={l.status} />
                  <p className="text-slate-600 dark:text-slate-300 mt-0.5">{l.message} ({l.recordsAffected} records)</p>
                </div>
                <span className="text-[10px] text-slate-400">{new Date(l.executedAt).toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
