import React, { createContext, useContext, useState } from 'react'

type Lang = 'en' | 'hi' | 'es' | 'fr'

const dict: Record<Lang, Record<string, string>> = {
  en: {
    dashboard: 'Dashboard',
    destinations: 'Global Explorer',
    worldMap: 'World Map',
    bookings: 'Bookings',
    itineraries: 'Trip Planner',
    wallet: 'Digital Wallet',
    aiAssistant: 'AI Travel Agent',
    analytics: 'Analytics & Reports',
    integrations: 'Integrations & Sync',
    searchPlaceholder: 'Search destinations, countries, bookings...',
    signOut: 'Sign Out',
  },
  hi: {
    dashboard: 'डैशबोर्ड',
    destinations: 'ग्लोबल एक्सप्लोरर',
    worldMap: 'विश्व मानचित्र',
    bookings: 'बुकिंग',
    itineraries: 'ट्रिप प्लानर',
    wallet: 'डिजिटल वॉलेट',
    aiAssistant: 'AI ट्रैवल एजेंट',
    analytics: 'विश्लेषण और रिपोर्ट',
    integrations: 'इंटीग्रेशन और सिंक',
    searchPlaceholder: 'गंतव्य, देश या बुकिंग खोजें...',
    signOut: 'साइन आउट',
  },
  es: {
    dashboard: 'Panel',
    destinations: 'Explorador Global',
    worldMap: 'Mapa Mundial',
    bookings: 'Reservas',
    itineraries: 'Planificador',
    wallet: 'Billetera Digital',
    aiAssistant: 'Agente IA',
    analytics: 'Analítica e Informes',
    integrations: 'Integraciones',
    searchPlaceholder: 'Buscar destinos, países, reservas...',
    signOut: 'Cerrar sesión',
  },
  fr: {
    dashboard: 'Tableau de bord',
    destinations: 'Explorateur Global',
    worldMap: 'Carte Mondiale',
    bookings: 'Réservations',
    itineraries: 'Planificateur',
    wallet: 'Portefeuille',
    aiAssistant: 'Agent IA',
    analytics: 'Analyses & Rapports',
    integrations: 'Intégrations',
    searchPlaceholder: 'Rechercher destinations, pays...',
    signOut: 'Déconnexion',
  },
}

const I18nContext = createContext<{ lang: Lang; setLang: (l: Lang) => void; t: (k: string) => string }>({
  lang: 'en',
  setLang: () => {},
  t: (k) => k,
})

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => (localStorage.getItem('vq_lang') as Lang) || 'en')
  const setLang = (l: Lang) => { setLangState(l); localStorage.setItem('vq_lang', l) }
  const t = (k: string) => dict[lang]?.[k] || dict.en[k] || k
  return <I18nContext.Provider value={{ lang, setLang, t }}>{children}</I18nContext.Provider>
}

export const useI18n = () => useContext(I18nContext)
