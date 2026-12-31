import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Globe2, Sparkles, ShieldCheck, BarChart3, ArrowRight, CheckCircle2 } from 'lucide-react'
import { useAuth, roleHomePath } from '../../context/AuthContext'

export default function AuthPage() {
  const { login, register } = useAuth()
  const navigate = useNavigate()
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [role, setRole] = useState('ROLE_CUSTOMER')
  const [orgName, setOrgName] = useState('')
  const [orgLicense, setOrgLicense] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setNotice('')
    setSubmitting(true)
    try {
      if (mode === 'login') {
        const user = await login(email, password)
        navigate(roleHomePath(user.role))
      } else {
        const res = await register({
          fullName, email, password, role,
          organizationName: orgName,
          organizationLicense: orgLicense,
        })
        if (res.pendingApproval) {
          setNotice(res.message || 'Partner account created and awaiting Super Admin approval.')
          setMode('login')
        } else {
          navigate(roleHomePath(res.user.role))
        }
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Authentication failed. Check backend server and credentials.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-[#F4F8FB] dark:bg-navy-950">
      {/* Hero Brand Panel */}
      <div className="hidden lg:flex lg:col-span-6 relative overflow-hidden bg-navy-900 text-white p-12 flex-col justify-between">
        <img
          src="https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1600&q=80"
          alt="Global ocean destination"
          className="absolute inset-0 w-full h-full object-cover opacity-25"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-navy-950/95 via-navy-900/85 to-ocean-700/70" />

        <div className="relative z-10 flex items-center gap-3">
          <img
            src={`${import.meta.env.BASE_URL}hunter-logo.jpg`}
            alt="Hunter Logo"
            className="h-12 w-12 rounded-2xl object-cover shadow-xl border border-turquoise-400/30"
          />
          <div>
            <p className="text-2xl font-extrabold tracking-tight">Hunt<span className="text-turquoise-400">er</span></p>
            <p className="text-xs uppercase tracking-widest text-turquoise-300/90">Hunt Your Next Horizon.</p>
          </div>
        </div>

        <div className="relative z-10 max-w-lg">
          <span className="vq-badge bg-turquoise-500/20 text-turquoise-300 border border-turquoise-400/30 mb-4">
            <Sparkles className="h-3.5 w-3.5" /> Enterprise AI Travel Intelligence
          </span>
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight">
            One Intelligent Command Center for Global Travel &amp; Tourism.
          </h1>
          <p className="mt-4 text-slate-300 leading-relaxed">
            Built for travelers, agencies, hotel groups, tour operators, and government tourism boards—powered by 195-country geography, all 36 India states &amp; UTs, explainable AI decisions, and automated analytics.
          </p>

          <div className="mt-8 grid grid-cols-3 gap-4">
            {[
              { icon: Globe2, num: '195', lbl: 'UN Countries' },
              { icon: BarChart3, num: '6', lbl: 'Role Dashboards' },
              { icon: ShieldCheck, num: '36', lbl: 'India States & UTs' },
            ].map((s) => (
              <div key={s.lbl} className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-4">
                <s.icon className="h-5 w-5 text-turquoise-300 mb-2" />
                <p className="text-2xl font-extrabold">{s.num}</p>
                <p className="text-xs text-slate-300">{s.lbl}</p>
              </div>
            ))}
          </div>
        </div>

        <p className="relative z-10 text-xs text-slate-400">
          Transparent sandbox indicators enabled for external GDS, payment, and offline fallback services.
        </p>
      </div>

      {/* Form Panel */}
      <div className="lg:col-span-6 flex items-center justify-center p-6 sm:p-10">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md vq-card p-8 shadow-elevated"
        >
          <div className="flex items-center gap-2.5 lg:hidden mb-6">
            <img
              src={`${import.meta.env.BASE_URL}hunter-logo.jpg`}
              alt="Hunter Logo"
              className="h-10 w-10 rounded-xl object-cover shadow border border-ocean-500/20"
            />
            <div>
              <span className="text-2xl font-extrabold text-navy-900 dark:text-white leading-none block">Hunt<span className="text-turquoise-500">er</span></span>
              <span className="text-[10px] uppercase tracking-widest text-ocean-600 dark:text-turquoise-400 font-semibold">Hunt Your Next Horizon.</span>
            </div>
          </div>

          <h2 className="text-2xl font-extrabold text-navy-900 dark:text-white">
            {mode === 'login' ? 'Sign in to Hunter' : 'Create your account'}
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {mode === 'login' ? 'Hunt Your Next Horizon — access your travel workspace.' : 'Join as a traveler or apply as a verified tourism partner.'}
          </p>

          {notice && (
            <div className="mt-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 p-3 text-xs text-emerald-800 dark:text-emerald-200 flex items-start gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{notice}</span>
            </div>
          )}
          {error && (
            <div className="mt-4 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 p-3 text-xs text-rose-700 dark:text-rose-200">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === 'register' && (
              <>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Full Name</label>
                  <input required value={fullName} onChange={(e) => setFullName(e.target.value)} className="vq-input" placeholder="e.g. Priya Sharma" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Account Role</label>
                  <select value={role} onChange={(e) => setRole(e.target.value)} className="vq-input">
                    <option value="ROLE_CUSTOMER">Customer / Traveler (Instant)</option>
                    <option value="ROLE_AGENCY">Travel Agency (Admin Approval)</option>
                    <option value="ROLE_HOTEL_PROVIDER">Hotel &amp; Service Provider (Admin Approval)</option>
                    <option value="ROLE_TOUR_OPERATOR">Tour Operator (Admin Approval)</option>
                  </select>
                </div>
                {role !== 'ROLE_CUSTOMER' && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1.5">Organization</label>
                      <input value={orgName} onChange={(e) => setOrgName(e.target.value)} className="vq-input" placeholder="Company name" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1.5">License ID</label>
                      <input value={orgLicense} onChange={(e) => setOrgLicense(e.target.value)} className="vq-input" placeholder="IATA / Reg #" />
                    </div>
                  </div>
                )}
              </>
            )}

            <div>
              <label className="block text-xs font-semibold mb-1.5">Email Address</label>
              <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="vq-input" placeholder="you@huntertravel.ai" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">Password</label>
              <input required type="password" minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} className="vq-input" placeholder="••••••••" />
            </div>

            <button disabled={submitting} type="submit" className="vq-btn-primary w-full py-3">
              {submitting ? 'Authenticating...' : mode === 'login' ? 'Sign In' : 'Create Account'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="mt-4 text-center text-xs text-slate-500">
            {mode === 'login' ? (
              <>New to Hunter? <button onClick={() => { setMode('register'); setError('') }} className="font-semibold text-ocean-600 dark:text-turquoise-400 hover:underline">Register now</button></>
            ) : (
              <>Already registered? <button onClick={() => { setMode('login'); setError('') }} className="font-semibold text-ocean-600 dark:text-turquoise-400 hover:underline">Sign in</button></>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  )
}
