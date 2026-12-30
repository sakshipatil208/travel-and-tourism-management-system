import React, { createContext, useContext, useEffect, useState } from 'react'
import api from '../api/client'
import type { CurrencyRate } from '../types'

interface CurrencyCtx {
  currency: string
  setCurrency: (c: string) => void
  rates: CurrencyRate[]
  format: (usdAmount: number | string | undefined | null) => string
  activeRate: CurrencyRate | undefined
}

const fallbackRates: CurrencyRate[] = [
  { code: 'USD', name: 'US Dollar', symbol: '$', rateFromUsd: 1, sourceName: 'Reference Baseline', live: false, updatedAt: '' },
  { code: 'INR', name: 'Indian Rupee', symbol: '₹', rateFromUsd: 83.5, sourceName: 'Reference Baseline', live: false, updatedAt: '' },
  { code: 'EUR', name: 'Euro', symbol: '€', rateFromUsd: 0.92, sourceName: 'Reference Baseline', live: false, updatedAt: '' },
  { code: 'GBP', name: 'British Pound', symbol: '£', rateFromUsd: 0.79, sourceName: 'Reference Baseline', live: false, updatedAt: '' },
]

const CurrencyContext = createContext<CurrencyCtx>({
  currency: 'USD',
  setCurrency: () => {},
  rates: fallbackRates,
  format: (v) => `$${Number(v || 0).toFixed(0)}`,
  activeRate: fallbackRates[0],
})

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const [currency, setCurrencyState] = useState<string>(() => localStorage.getItem('vq_currency') || 'USD')
  const [rates, setRates] = useState<CurrencyRate[]>(fallbackRates)

  useEffect(() => {
    api.get<CurrencyRate[]>('/currencies')
      .then((res) => { if (res.data?.length) setRates(res.data) })
      .catch(() => {})
  }, [])

  const setCurrency = (c: string) => {
    setCurrencyState(c)
    localStorage.setItem('vq_currency', c)
  }

  const activeRate = rates.find((r) => r.code === currency) || rates[0]

  const format = (usdAmount: number | string | undefined | null) => {
    const val = Number(usdAmount || 0) * Number(activeRate?.rateFromUsd || 1)
    const sym = activeRate?.symbol || '$'
    const maxFrac = activeRate?.code === 'JPY' || activeRate?.code === 'INR' ? 0 : Math.abs(val) >= 100 ? 0 : 2
    return `${sym}${val.toLocaleString(undefined, { maximumFractionDigits: maxFrac })}`
  }

  return (
    <CurrencyContext.Provider value={{ currency, setCurrency, rates, format, activeRate }}>
      {children}
    </CurrencyContext.Provider>
  )
}

export const useCurrency = () => useContext(CurrencyContext)
