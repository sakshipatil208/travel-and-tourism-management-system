import React from 'react'
import { motion } from 'framer-motion'
import { Sparkles, CheckCircle2, XCircle, AlertTriangle, Inbox } from 'lucide-react'
import type { AiRecommendation } from '../../types'

export function KpiCard({
  label,
  value,
  sublabel,
  icon: Icon,
  trend,
  accent = 'from-ocean-600 to-turquoise-500',
}: {
  label: string
  value: string | number
  sublabel?: string
  icon: React.ElementType
  trend?: string
  accent?: string
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28 }}
      className="vq-card p-5 relative overflow-hidden group hover:shadow-elevated"
    >
      <div className={`absolute -right-6 -top-6 h-24 w-24 rounded-full bg-gradient-to-br ${accent} opacity-10 group-hover:opacity-20 transition`} />
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">{label}</p>
          <p className="mt-2 text-2xl font-extrabold tracking-tight text-navy-900 dark:text-white">{value}</p>
          {sublabel && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{sublabel}</p>}
        </div>
        <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${accent} text-white shadow-sm`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
      {trend && (
        <div className="mt-3 inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
          {trend}
        </div>
      )}
    </motion.div>
  )
}

export function StatusBadge({ status }: { status: string }) {
  const s = status?.toUpperCase() || ''
  const cls =
    ['ACTIVE', 'CONFIRMED', 'PAID', 'COMPLETED', 'APPROVED', 'VALID', 'SUCCESS', 'LIVE_CONNECTED', 'LIVE_READY', 'OPEN_MAP_ACTIVE', 'SCHEDULED'].includes(s)
      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300'
      : ['PENDING', 'PENDING_APPROVAL', 'CHECKED_IN', 'SANDBOX', 'LOCAL_FALLBACK', 'MODERATE', 'PARTIAL', 'DELAYED', 'RESERVED'].includes(s)
        ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300'
        : ['CANCELLED', 'REJECTED', 'SUSPENDED', 'CRITICAL', 'HIGH', 'EXPIRED', 'UNAVAILABLE', 'FAILED', 'DISCONNECTED'].includes(s)
          ? 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300'
          : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
  return <span className={`vq-badge ${cls}`}>{s.replaceAll('_', ' ')}</span>
}

export function SkeletonGrid({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="vq-card p-5 animate-pulse space-y-3">
          <div className="h-3 w-24 rounded bg-slate-200 dark:bg-slate-700" />
          <div className="h-8 w-32 rounded bg-slate-200 dark:bg-slate-700" />
          <div className="h-3 w-40 rounded bg-slate-100 dark:bg-slate-800" />
        </div>
      ))}
    </div>
  )
}

export function EmptyState({ title, subtitle, action }: { title: string; subtitle: string; action?: React.ReactNode }) {
  return (
    <div className="vq-card p-10 flex flex-col items-center justify-center text-center">
      <div className="h-14 w-14 rounded-2xl bg-ocean-600/10 text-ocean-600 dark:text-turquoise-400 flex items-center justify-center mb-3">
        <Inbox className="h-7 w-7" />
      </div>
      <h3 className="text-base font-bold text-navy-900 dark:text-white">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function AiInsightsPanel({
  items,
  onReview,
  onGenerate,
  title = 'AI Decision Intelligence',
}: {
  items: AiRecommendation[]
  onReview?: (id: number, status: 'APPROVED' | 'DISMISSED') => void
  onGenerate?: () => void
  title?: string
}) {
  return (
    <div className="vq-card p-5 border-l-4 border-l-turquoise-500">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-navy-900 to-turquoise-500 text-white flex items-center justify-center">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <h3 className="font-bold text-navy-900 dark:text-white">{title}</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">Explainable recommendations requiring human sign-off</p>
          </div>
        </div>
        {onGenerate && (
          <button onClick={onGenerate} className="vq-btn-secondary text-xs py-1.5 px-3">
            <Sparkles className="h-3.5 w-3.5 text-turquoise-500" /> Scan DB Now
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <p className="text-sm text-slate-500 dark:text-slate-400 py-4">No AI recommendations yet. Trigger a scan to analyze live booking and demand patterns.</p>
      ) : (
        <div className="space-y-3">
          {items.slice(0, 5).map((rec) => (
            <div key={rec.id} className="rounded-xl border border-slate-200 dark:border-slate-700/70 bg-slate-50/70 dark:bg-navy-800/50 p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex-1 min-w-[200px]">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="vq-badge bg-ocean-600/10 text-ocean-700 dark:text-turquoise-400">{rec.category}</span>
                    <span className="vq-badge bg-slate-200/80 dark:bg-slate-700 text-slate-700 dark:text-slate-200">
                      {rec.confidencePct}% confidence
                    </span>
                    <StatusBadge status={rec.status} />
                  </div>
                  <h4 className="font-semibold text-sm text-navy-900 dark:text-white">{rec.title}</h4>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{rec.summary}</p>
                  <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                    <AlertTriangle className="inline h-3 w-3 mr-1 text-amber-500" />
                    <strong>Reason:</strong> {rec.rationale}
                  </p>
                </div>
                {onReview && rec.status === 'PENDING' && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => onReview(rec.id, 'APPROVED')}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white px-2.5 py-1.5 text-xs font-semibold transition"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                    </button>
                    <button
                      onClick={() => onReview(rec.id, 'DISMISSED')}
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-200 dark:bg-slate-700 hover:bg-rose-100 hover:text-rose-700 text-slate-700 dark:text-slate-200 px-2.5 py-1.5 text-xs font-semibold transition"
                    >
                      <XCircle className="h-3.5 w-3.5" /> Dismiss
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
