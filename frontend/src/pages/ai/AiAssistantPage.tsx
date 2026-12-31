import React, { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Bot, Send, Sparkles, Wrench } from 'lucide-react'
import api from '../../api/client'
import { StatusBadge } from '../../components/ui/Common'

interface Msg { id?: number; sender: string; content: string; engineMode?: string; toolsInvoked?: string[]; createdAt?: string }

const QUICK_PROMPTS = [
  'Create a 3-day itinerary for Nashik, Maharashtra',
  'Guide me on visiting Trimbakeshwar in Nashik',
  'Estimate budget for Kyoto for 5 days for 2 people',
  'Check safety and travel risk for India',
  'Compare top curated travel packages',
  'Show my booking status and vouchers',
]

function renderInline(text: string): React.ReactNode[] {
  // Renders [label](url), **bold**, *italic*, `code` cleanly without raw markdown symbols
  const tokenRe = /(\[[^\]]+\]\(https?:\/\/[^)]+\)|\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g
  const parts = text.split(tokenRe)
  return parts.map((part, i) => {
    const linkMatch = part.match(/^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/)
    if (linkMatch) {
      return (
        <a key={i} href={linkMatch[2]} target="_blank" rel="noreferrer" className="underline font-semibold text-ocean-600 dark:text-turquoise-300 hover:opacity-80">
          {linkMatch[1]}
        </a>
      )
    }
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={i} className="font-bold">{part.slice(2, -2)}</strong>
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return <code key={i} className="font-mono text-xs px-1.5 py-0.5 rounded bg-black/10 dark:bg-white/10">{part.slice(1, -1)}</code>
    }
    if (part.startsWith('*') && part.endsWith('*')) {
      return <em key={i} className="italic opacity-90">{part.slice(1, -1)}</em>
    }
    return <React.Fragment key={i}>{part}</React.Fragment>
  })
}

function FormattedMessage({ content }: { content: string }) {
  const lines = content.split('\n')
  return (
    <div className="space-y-1">
      {lines.map((line, i) => {
        if (!line.trim()) return <div key={i} className="h-1.5" />
        if (line.trim().startsWith('- ')) {
          const indent = line.startsWith('  ') ? 'ml-5' : 'ml-2'
          return (
            <div key={i} className={`flex items-start gap-2 ${indent}`}>
              <span className="mt-2 h-1.5 w-1.5 rounded-full bg-turquoise-500 shrink-0" />
              <span>{renderInline(line.trim().slice(2))}</span>
            </div>
          )
        }
        return <p key={i}>{renderInline(line)}</p>
      })}
    </div>
  )
}

export default function AiAssistantPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [messages, setMessages] = useState<Msg[]>([])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [engineMode, setEngineMode] = useState('HUNTER_LIVE_RAG_AI')
  const endRef = useRef<HTMLDivElement>(null)
  const autoSentRef = useRef(false)

  useEffect(() => {
    api.get('/ai/history').then((r) => {
      if (r.data?.length) {
        setMessages(r.data)
        setEngineMode(r.data[r.data.length - 1].engineMode || 'HUNTER_LIVE_RAG_AI')
      } else {
        setMessages([{
          sender: 'ASSISTANT',
          content: "Hello! I'm **Hunter AI** — *Hunt Your Next Horizon.* Ask me about **any real place** (e.g., Trimbakeshwar, Muktidham, Kyoto, Paris), request a **verified GPS itinerary**, **estimate budgets**, **compare packages**, **check safety & emergency numbers**, or view your **bookings**!",
          engineMode: 'HUNTER_LIVE_RAG_AI',
        }])
      }
      const qp = searchParams.get('prompt')
      if (qp && !autoSentRef.current) {
        autoSentRef.current = true
        setSearchParams({}, { replace: true })
        setTimeout(() => send(qp), 150)
      }
    })
  }, [])

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages])

  const send = async (text?: string) => {
    const prompt = (text ?? input).trim()
    if (!prompt || sending) return
    setInput('')
    setMessages((m) => [...m, { sender: 'USER', content: prompt }])
    setSending(true)
    try {
      const { data } = await api.post('/ai/chat', { message: prompt })
      setEngineMode(data.engineMode)
      setMessages((m) => [...m, {
        sender: 'ASSISTANT',
        content: data.reply,
        engineMode: data.engineMode,
        toolsInvoked: data.toolsInvoked,
        createdAt: data.createdAt,
      }])
    } catch (err: any) {
      setMessages((m) => [...m, {
        sender: 'ASSISTANT',
        content: `Sorry, I couldn't complete that request right now (${err?.message || 'network error'}). Please try again.`,
        engineMode: 'LOCAL_FALLBACK',
      }])
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="space-y-4 h-[calc(100vh-8rem)] flex flex-col">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900 dark:text-white flex items-center gap-2">
            <Bot className="h-6 w-6 text-turquoise-500" /> AI Travel &amp; Decision Intelligence Agent
          </h1>
          <p className="text-xs text-slate-500">Live verified RAG assistant with GPS-checked itineraries, Wikipedia landmark guides, budget optimizer, safety checks &amp; bookings.</p>
        </div>
        <StatusBadge status={engineMode === 'LLM_CONNECTED' || engineMode === 'HUNTER_LIVE_RAG_AI' ? 'LIVE_CONNECTED' : 'LOCAL_FALLBACK'} />
      </div>

      {/* Quick chips */}
      <div className="flex flex-wrap gap-2">
        {QUICK_PROMPTS.map((q) => (
          <button key={q} onClick={() => send(q)} className="rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-900 px-3 py-1.5 text-xs font-medium hover:border-turquoise-500 hover:text-ocean-600 transition">
            <Sparkles className="inline h-3 w-3 mr-1 text-turquoise-500" />{q}
          </button>
        ))}
      </div>

      {/* Chat Panel */}
      <div className="vq-card flex-1 flex flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.map((m, i) => (
            <div key={i} className={`flex ${m.sender === 'USER' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-2xl rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                m.sender === 'USER'
                  ? 'bg-gradient-to-r from-navy-900 to-ocean-600 text-white rounded-br-sm'
                  : 'bg-slate-100 dark:bg-navy-800 text-slate-800 dark:text-slate-100 rounded-bl-sm'
              }`}>
                <FormattedMessage content={m.content} />
                {m.toolsInvoked && m.toolsInvoked.length > 0 && (
                  <div className="mt-2.5 pt-2 border-t border-slate-300/40 dark:border-slate-600/40 flex flex-wrap gap-1.5 items-center text-[10px] font-mono opacity-80">
                    <Wrench className="h-3 w-3" />
                    {m.toolsInvoked.map((t) => <span key={t} className="px-1.5 py-0.5 rounded bg-black/10 dark:bg-white/10">{t}</span>)}
                  </div>
                )}
              </div>
            </div>
          ))}
          {sending && (
            <div className="flex justify-start">
              <div className="rounded-2xl bg-slate-100 dark:bg-navy-800 px-4 py-3 text-xs text-slate-500 animate-pulse">
                Fetching verified real-world data &amp; GPS coordinates...
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>

        <form onSubmit={(e) => { e.preventDefault(); send() }} className="p-3 border-t border-slate-200 dark:border-slate-700 flex gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about any place, itinerary, budget, safety check, or booking..."
            className="vq-input flex-1"
          />
          <button disabled={sending} type="submit" className="vq-btn-primary px-5">
            <Send className="h-4 w-4" /> Send
          </button>
        </form>
      </div>
    </div>
  )
}
