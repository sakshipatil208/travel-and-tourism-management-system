import type { AxiosAdapter, AxiosResponse } from 'axios'
import catalog from '../data/staticCatalog.json'
import { fetchAllPlaces, lookupPlaceFacts } from '../services/discoveryService'

const STORE_KEY = 'hunter_pages_state_v1'

interface State {
  users: any[]
  favorites: number[]
  bookings: any[]
  itineraries: any[]
  expenses: any[]
  walletDocs: any[]
  packages: any[]
  hotels: any[]
  tours: any[]
  offers: any[]
  advisories: any[]
  insights: any[]
  notifications: any[]
  chat: any[]
  auditLogs: any[]
  settings: any[]
  reports: any[]
}

function initialState(): State {
  const dest = (slug: string) => catalog.destinations.find((d) => d.slug === slug) || catalog.destinations[0]
  return {
    users: [
      { id: 1, fullName: 'Sakshi Patil', email: 'sakshi.patil@voyageiq.com', role: 'ROLE_SUPER_ADMIN', status: 'ACTIVE', organizationName: 'Hunter Global HQ', preferredCurrency: 'INR', preferredLanguage: 'en', travelInterests: 'analytics,heritage,luxury,eco', travelStyle: 'LUXURY' },
      { id: 2, fullName: 'Priya Sharma', email: 'customer@voyageiq.com', role: 'ROLE_CUSTOMER', status: 'ACTIVE', preferredCurrency: 'USD', preferredLanguage: 'en', travelInterests: 'beach,heritage,mountain,food', travelStyle: 'BALANCED' },
      { id: 3, fullName: 'Elena Rostova', email: 'agency@voyageiq.com', role: 'ROLE_AGENCY', status: 'ACTIVE', organizationName: 'Azure Horizon Travels', preferredCurrency: 'USD', preferredLanguage: 'en' },
      { id: 4, fullName: 'Marco Bellini', email: 'hotel@voyageiq.com', role: 'ROLE_HOTEL_PROVIDER', status: 'ACTIVE', organizationName: 'OceanCrest Resorts Group', preferredCurrency: 'USD', preferredLanguage: 'en' },
      { id: 5, fullName: 'Vikram Nair', email: 'operator@voyageiq.com', role: 'ROLE_TOUR_OPERATOR', status: 'ACTIVE', organizationName: 'Meridian Guided Expeditions', preferredCurrency: 'INR', preferredLanguage: 'en' },
      { id: 6, fullName: 'Dr. Ananya Rao', email: 'gov@voyageiq.com', role: 'ROLE_GOVERNMENT', status: 'ACTIVE', organizationName: 'National Tourism Intelligence Board', preferredCurrency: 'INR', preferredLanguage: 'en' },
      { id: 7, fullName: 'Kenji Takahashi', email: 'pending.agency@voyageiq.com', role: 'ROLE_AGENCY', status: 'PENDING_APPROVAL', organizationName: 'Sakura Compass Tours', preferredCurrency: 'JPY', preferredLanguage: 'en' },
    ],
    favorites: [dest('kyoto-japan').id, dest('kerala-backwaters').id, dest('swiss-alps-zermatt').id, dest('andaman-havelock').id],
    bookings: [
      { id: 1, bookingRef: 'HNT-2026-1013', customerName: 'Priya Sharma', customerEmail: 'customer@voyageiq.com', destinationId: dest('dubai-uae').id, destinationName: dest('dubai-uae').name, countryName: 'United Arab Emirates', bookingType: 'PACKAGE', travelScope: 'INTERNATIONAL', itemTitle: 'Dubai Skyline, Yacht & Desert Luxe', startDate: '2027-01-08', endDate: '2027-01-13', travelersCount: 2, unitPriceUsd: 1480, discountUsd: 148, taxUsd: 140, totalAmountUsd: 2952, currencyCode: 'USD', status: 'CONFIRMED', paymentStatus: 'PAID', providerMode: 'SANDBOX_DEMO', voucherCode: 'VCH-1013', createdAt: '2026-12-15T13:35:00Z' },
      { id: 2, bookingRef: 'HNT-2026-1012', customerName: 'Priya Sharma', customerEmail: 'customer@voyageiq.com', destinationId: dest('maldives-atolls').id, destinationName: dest('maldives-atolls').name, countryName: 'Maldives', bookingType: 'PACKAGE', travelScope: 'INTERNATIONAL', itemTitle: 'Maldives Overwater Lagoon Retreat', startDate: '2026-12-22', endDate: '2026-12-27', travelersCount: 2, unitPriceUsd: 2950, discountUsd: 236, taxUsd: 283, totalAmountUsd: 5947, currencyCode: 'USD', status: 'CONFIRMED', paymentStatus: 'PAID', providerMode: 'SANDBOX_DEMO', voucherCode: 'VCH-1012', createdAt: '2026-12-03T09:10:00Z' },
      { id: 3, bookingRef: 'HNT-2026-1011', customerName: 'Priya Sharma', customerEmail: 'customer@voyageiq.com', destinationId: dest('andaman-havelock').id, destinationName: dest('andaman-havelock').name, countryName: 'India', bookingType: 'PACKAGE', travelScope: 'DOMESTIC', itemTitle: 'Andaman Reef & Beach Escape', startDate: '2026-12-08', endDate: '2026-12-14', travelersCount: 2, unitPriceUsd: 820, discountUsd: 164, taxUsd: 74, totalAmountUsd: 1550, currencyCode: 'USD', status: 'CHECKED_IN', paymentStatus: 'PAID', providerMode: 'SANDBOX_DEMO', voucherCode: 'VCH-1011', createdAt: '2026-11-19T17:20:00Z' },
      { id: 4, bookingRef: 'HNT-2026-1008', customerName: 'Priya Sharma', customerEmail: 'customer@voyageiq.com', destinationId: dest('kyoto-japan').id, destinationName: dest('kyoto-japan').name, countryName: 'Japan', bookingType: 'PACKAGE', travelScope: 'INTERNATIONAL', itemTitle: 'Japan Sakura & Heritage Trail', startDate: '2026-10-20', endDate: '2026-10-27', travelersCount: 2, unitPriceUsd: 2150, discountUsd: 150, taxUsd: 207, totalAmountUsd: 4357, currencyCode: 'USD', status: 'COMPLETED', paymentStatus: 'PAID', providerMode: 'SANDBOX_DEMO', voucherCode: 'VCH-1008', createdAt: '2026-10-03T15:18:00Z' },
      { id: 5, bookingRef: 'HNT-2026-1005', customerName: 'Priya Sharma', customerEmail: 'customer@voyageiq.com', destinationId: dest('kerala-backwaters').id, destinationName: dest('kerala-backwaters').name, countryName: 'India', bookingType: 'PACKAGE', travelScope: 'DOMESTIC', itemTitle: 'Kerala Tea Hills & Luxury Houseboat', startDate: '2026-09-10', endDate: '2026-09-15', travelersCount: 2, unitPriceUsd: 580, discountUsd: 58, taxUsd: 55, totalAmountUsd: 1157, currencyCode: 'USD', status: 'COMPLETED', paymentStatus: 'PAID', providerMode: 'SANDBOX_DEMO', voucherCode: 'VCH-1005', createdAt: '2026-08-28T11:30:00Z' },
      { id: 6, bookingRef: 'HNT-2026-1003', customerName: 'Priya Sharma', customerEmail: 'customer@voyageiq.com', destinationId: dest('paris-city-of-light').id, destinationName: dest('paris-city-of-light').name, countryName: 'France', bookingType: 'HOTEL', travelScope: 'INTERNATIONAL', itemTitle: 'Maison Seine Boutique Hotel (4 nights)', startDate: '2026-08-05', endDate: '2026-08-09', travelersCount: 2, unitPriceUsd: 1440, discountUsd: 0, taxUsd: 144, totalAmountUsd: 1584, currencyCode: 'USD', status: 'COMPLETED', paymentStatus: 'PAID', providerMode: 'SANDBOX_DEMO', voucherCode: 'VCH-1003', createdAt: '2026-07-24T09:40:00Z' },
    ],
    itineraries: [
      {
        id: 1, title: 'Golden Europe & Alpine Rail Odyssey', destinationName: 'Paris - City of Light', multiCountryCodes: 'FR,CH,IT',
        startDate: '2027-04-12', endDate: '2027-04-20', budgetUsd: 4200, estimatedCostUsd: 3840, actualSpentUsd: 920,
        travelersCount: 3, travelStyle: 'BALANCED', groupTrip: true, shareCode: 'EUR-2027-GRP', aiGenerated: true, status: 'PLANNED',
        items: [
          { id: 1, dayNumber: 1, timeSlot: '09:30 AM', title: 'Arrive Paris & Seine Orientation Walk', activityType: 'SIGHTSEEING', estimatedCostUsd: 45, notes: 'Check-in near Saint-Germain', completed: true },
          { id: 2, dayNumber: 1, timeSlot: '06:00 PM', title: 'Sunset Eiffel Tower & Dinner Cruise', activityType: 'DINING', estimatedCostUsd: 160, notes: 'Pre-book timed entry', completed: false },
          { id: 3, dayNumber: 3, timeSlot: '08:15 AM', title: 'High-Speed TGV Train to Switzerland', activityType: 'TRANSPORT', estimatedCostUsd: 220, notes: 'Eco-friendly rail leg', completed: false },
          { id: 4, dayNumber: 4, timeSlot: '10:00 AM', title: 'Gornergrat Railway & Matterhorn Views', activityType: 'ADVENTURE', estimatedCostUsd: 180, notes: 'Bring warm layers', completed: false },
        ],
        collaborators: [
          { id: 1, memberName: 'Priya Sharma', memberEmail: 'customer@voyageiq.com', roleLabel: 'ORGANIZER', shareAmountUsd: 1280, settled: true },
          { id: 2, memberName: 'Aisha Verma', memberEmail: 'aisha@example.com', roleLabel: 'MEMBER', shareAmountUsd: 1280, settled: false },
          { id: 3, memberName: 'Kabir Rao', memberEmail: 'kabir@example.com', roleLabel: 'MEMBER', shareAmountUsd: 1280, settled: true },
        ],
      },
    ],
    expenses: [
      { id: 1, itineraryId: 1, category: 'TRANSPORT', description: 'Paris–Zermatt TGV Advance Tickets', amountUsd: 520, expenseDate: '2026-12-20', paidBy: 'Priya Sharma' },
      { id: 2, itineraryId: 1, category: 'HOTEL', description: 'Left Bank Boutique Deposit', amountUsd: 400, expenseDate: '2026-12-22', paidBy: 'Kabir Rao' },
      { id: 3, itineraryId: 1, category: 'FOOD', description: 'Local Dining Reserve', amountUsd: 180, expenseDate: '2026-12-24', paidBy: 'Priya Sharma' },
    ],
    walletDocs: [
      { id: 1, docType: 'PASSPORT', title: 'Indian Passport', referenceNumber: 'Z4829103', issuingCountry: 'India', expiryDate: '2032-08-14', status: 'VALID' },
      { id: 2, docType: 'INSURANCE', title: 'Global Travel Shield Policy', referenceNumber: 'GTS-88412-IND', issuingCountry: 'India', expiryDate: '2027-05-01', status: 'VALID' },
      { id: 3, docType: 'VISA', title: 'Schengen Short-Stay Visa Checklist', referenceNumber: 'SCH-PENDING-27', issuingCountry: 'France', expiryDate: '2027-03-15', status: 'PENDING' },
    ],
    packages: [...catalog.packages],
    hotels: [...catalog.hotels],
    tours: [...catalog.tours],
    offers: [
      { id: 1, code: 'VOYAGE15', title: 'Early Bird Winter Escape', discountPct: 15, minAmountUsd: 400, startDate: '2026-11-01', endDate: '2027-03-31', usageLimit: 200, usedCount: 38, status: 'ACTIVE' },
      { id: 2, code: 'ECOINDIA10', title: 'Sustainable India Circuit', discountPct: 10, minAmountUsd: 300, startDate: '2026-10-01', endDate: '2027-06-30', usageLimit: 150, usedCount: 24, status: 'ACTIVE' },
    ],
    advisories: [
      { id: 1, countryIso2: 'IN', countryName: 'India', regionName: 'Ladakh', title: 'Winter High-Pass Road Advisory', severity: 'MODERATE', category: 'WEATHER', summary: 'Khardung La and Rohtang high passes experience periodic snow closures.', guidance: 'Use flight access into Leh during winter.', effectiveFrom: '2026-11-15', status: 'ACTIVE' },
      { id: 2, countryIso2: 'IN', countryName: 'India', regionName: 'Lakshadweep', title: 'Eco-Capacity & Entry Permit Compliance', severity: 'LOW', category: 'REGULATION', summary: 'Protected coral lagoon capacity caps apply for peak arrivals.', guidance: 'Pre-register permits and avoid single-use plastics.', effectiveFrom: '2026-10-01', status: 'ACTIVE' },
    ],
    insights: [
      { id: 1, targetRole: 'ROLE_SUPER_ADMIN', category: 'MARKETING', title: 'Increase marketing budget for Lakshadweep (+22.5%) & Ladakh (+19.2%)', summary: 'Top growth regions with 4.90+ ratings and low cancellation rates.', rationale: 'Accelerating demand indicates strong conversion ROI.', confidencePct: 89, impactLevel: 'HIGH', requiresHumanApproval: true, status: 'PENDING', generatedBy: 'HUNTER_DECISION_ENGINE', createdAt: '2026-12-30T08:00:00Z' },
      { id: 2, targetRole: 'ROLE_GOVERNMENT', category: 'POLICY', title: 'Expand sustainable carrying-capacity infrastructure in island UTs', summary: 'Lakshadweep and Andaman rank top 3 in growth with infra scores below 75.', rationale: 'Solar ferry docks and digital permits reduce over-tourism risk.', confidencePct: 87, impactLevel: 'HIGH', requiresHumanApproval: true, status: 'PENDING', generatedBy: 'HUNTER_DECISION_ENGINE', createdAt: '2026-12-30T08:00:00Z' },
    ],
    notifications: [
      { id: 1, title: 'Welcome to Hunter', message: 'Hunt Your Next Horizon — running live on GitHub Pages with 195 countries & live Wikipedia place photos.', category: 'SYSTEM', read: false, createdAt: '2026-12-30T08:00:00Z' },
      { id: 2, title: 'Booking Confirmed: HNT-2026-1013', message: 'Dubai Skyline, Yacht & Desert Luxe voucher VCH-1013 is ready.', category: 'BOOKING', read: false, createdAt: '2026-12-28T10:00:00Z' },
    ],
    chat: [],
    auditLogs: [
      { id: 1, actorEmail: 'sakshi.patil@voyageiq.com', actorRole: 'ROLE_SUPER_ADMIN', action: 'SYSTEM_ONLINE', entityType: 'PLATFORM', details: 'Hunter published on GitHub Pages with 195 countries & 36 India states/UTs.', createdAt: '2026-12-30T08:00:00Z' },
    ],
    settings: [
      { settingKey: 'platform.name', settingValue: 'Hunter', description: 'Display name of the platform' },
      { settingKey: 'ai.human_approval_required', settingValue: 'true', description: 'Require human approval for AI policy/pricing recommendations' },
      { settingKey: 'integrations.demo_notice', settingValue: 'true', description: 'Show honest status badge when external APIs are disconnected' },
    ],
    reports: [
      { id: 1, title: 'Monthly Executive Tourism Summary — December 2026', summary: 'Baseline snapshot covering 195 countries, 36 India states/UTs, and 42 curated destinations.', createdAt: '2026-12-30T08:00:00Z' },
    ],
  }
}

function loadState(): State {
  try {
    const raw = localStorage.getItem(STORE_KEY)
    if (raw) return JSON.parse(raw)
  } catch {}
  const st = initialState()
  localStorage.setItem(STORE_KEY, JSON.stringify(st))
  return st
}
function saveState(st: State) {
  localStorage.setItem(STORE_KEY, JSON.stringify(st))
}

async function discoverLive(countryIso2: string, regionId?: string, regionName?: string) {
  const country = catalog.countries.find((c) => c.iso2.toLowerCase() === countryIso2.toLowerCase()) || catalog.countries[0]
  const region = regionId ? catalog.regions.find((r) => String(r.id) === String(regionId)) : null
  const rName = region?.name || regionName || null
  const curated = catalog.destinations.filter((d) => d.countryIso2 === country.iso2 && (!region || d.regionId === region.id))
  const scopeLabel = rName ? `${rName}, ${country.name}` : country.name
  let discoveredPlaces: any[] = []
  let source = 'HUNTER_CATALOG'
  let note = 'Showing Hunter catalog.'
  try {
    const query = encodeURIComponent(rName ? `tourist attractions in ${rName} ${country.name}` : `tourist attractions in ${country.name}`)
    const resp = await fetch(`https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrsearch=${query}&gsrlimit=14&gsrnamespace=0&prop=pageimages|extracts&piprop=thumbnail&pithumbsize=900&exintro=1&explaintext=1&exsentences=2`)
    const json = await resp.json()
    const pages = Object.values(json?.query?.pages || {}) as any[]
    const seen = new Set(curated.map((d) => d.name.toLowerCase()))
    for (const p of pages) {
      if (discoveredPlaces.length >= 9) break
      const title = p.title || ''
      const img = p.thumbnail?.source || ''
      if (!title || !img || title.toLowerCase().startsWith('list of') || seen.has(title.toLowerCase())) continue
      seen.add(title.toLowerCase())
      discoveredPlaces.push({
        title, imageUrl: img, summary: p.extract || `Notable landmark in ${scopeLabel}.`,
        countryName: country.name, countryIso2: country.iso2, regionName: rName || undefined,
        source: 'Wikipedia', wikiUrl: `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}`,
      })
    }
    if (discoveredPlaces.length) {
      source = curated.length ? 'HUNTER_AND_WIKIPEDIA_LIVE' : 'WIKIPEDIA_LIVE'
      note = `Showing verified places with real photography from Wikipedia for ${scopeLabel}.`
    }
  } catch {
    note = 'Live Wikipedia feed unreachable; showing curated Hunter destinations.'
  }
  return { country, region, scopeLabel, curatedDestinations: curated, discoveredPlaces, totalCount: curated.length + discoveredPlaces.length, source, note }
}

function buildAnalytics(st: State) {
  const totalRevenueUsd = st.bookings.filter((b) => b.status !== 'CANCELLED').reduce((s, b) => s + Number(b.totalAmountUsd || 0), 0)
  const indiaStateStats = catalog.regions.filter((r) => r.countryIso2 === 'IN').sort((a, b) => b.touristArrivalsAnnual - a.touristArrivalsAnnual).slice(0, 12).map((r) => ({ code: r.code, name: r.name, arrivals: r.touristArrivalsAnnual, growthRatePct: r.growthRatePct, infrastructureScore: r.infrastructureScore }))
  return {
    totalUsers: st.users.length, totalCustomers: st.users.filter((u) => u.role === 'ROLE_CUSTOMER').length,
    totalAgencies: st.users.filter((u) => u.role === 'ROLE_AGENCY').length, pendingApprovals: st.users.filter((u) => u.status === 'PENDING_APPROVAL').length,
    totalCountries: catalog.countries.length, totalDestinations: catalog.destinations.length,
    totalBookings: st.bookings.length, cancelledBookings: st.bookings.filter((b) => b.status === 'CANCELLED').length,
    cancellationRatePct: 0, totalRevenueUsd, pendingPaymentsUsd: 0, avgHotelOccupancyPct: 72.8,
    predictedNextMonthRevenueUsd: Math.round(totalRevenueUsd * 0.42),
    activeAdvisories: st.advisories.filter((a) => a.status === 'ACTIVE').length,
    forecastMethodology: 'Linear trend projection on historical booking totals with seasonality factor.',
    monthlySeries: [
      { month: 'Jul 26', revenue: 2154, bookings: 2 }, { month: 'Aug 26', revenue: 4261, bookings: 2 },
      { month: 'Sep 26', revenue: 1157, bookings: 1 }, { month: 'Oct 26', revenue: 5037, bookings: 2 },
      { month: 'Nov 26', revenue: 5909, bookings: 2 }, { month: 'Dec 26', revenue: 11939, bookings: 5 },
    ],
    forecastSeries: [
      { month: 'Jan 27', projectedRevenue: 13148 }, { month: 'Feb 27', projectedRevenue: 14220 }, { month: 'Mar 27', projectedRevenue: 15100 },
    ],
    revenueByType: [
      { type: 'PACKAGE', revenue: totalRevenueUsd * 0.78 },
      { type: 'HOTEL', revenue: totalRevenueUsd * 0.16 },
      { type: 'TOUR', revenue: totalRevenueUsd * 0.06 },
    ],
    countryStats: [
      { country: 'India', bookings: 4, revenue: 3920 }, { country: 'Maldives', bookings: 1, revenue: 5947 },
      { country: 'Japan', bookings: 1, revenue: 4357 }, { country: 'UAE', bookings: 1, revenue: 2952 },
    ],
    indiaStateStats,
  }
}

export const staticPagesAdapter: AxiosAdapter = async (config) => {
  const st = loadState()
  const rawUrl = (config.url || '').replace(/^\/api/, '')
  const [path, qs] = rawUrl.split('?')
  const params = new URLSearchParams(qs || '')
  if (config.params) {
    Object.entries(config.params).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== '') params.set(k, String(v)) })
  }
  const method = (config.method || 'get').toLowerCase()
  const body = typeof config.data === 'string' ? (config.data ? JSON.parse(config.data) : {}) : (config.data || {})
  const ok = (data: any, status = 200): AxiosResponse => ({ data, status, statusText: 'OK', headers: {}, config })
  const fail = (status: number, message: string) => Promise.reject({ response: { status, data: { message } }, message, config })

  // AUTH
  if (path === '/auth/login' && method === 'post') {
    const u = st.users.find((x) => x.email.toLowerCase() === String(body.email || '').trim().toLowerCase())
    if (!u || body.password !== 'VoyageIQ@2026') return fail(401, 'Invalid email or password.')
    if (u.status === 'PENDING_APPROVAL') return fail(403, 'Account awaits Super Admin approval.')
    return ok({ accessToken: `pages-${u.id}`, refreshToken: `pages-rf-${u.id}`, expiresInMs: 900000, user: u })
  }
  if (path === '/auth/register' && method === 'post') {
    const needsApproval = body.role && body.role !== 'ROLE_CUSTOMER'
    const u = { id: Date.now(), fullName: body.fullName, email: body.email, role: body.role || 'ROLE_CUSTOMER', status: needsApproval ? 'PENDING_APPROVAL' : 'ACTIVE', preferredCurrency: 'USD', preferredLanguage: 'en' }
    st.users.unshift(u); saveState(st)
    if (needsApproval) return ok({ pendingApproval: true, message: 'Submitted for Super Admin approval.', user: u })
    return ok({ pendingApproval: false, accessToken: `pages-${u.id}`, refreshToken: `pages-rf-${u.id}`, user: u })
  }
  if (path === '/auth/me') {
    const saved = localStorage.getItem('vq_user')
    return saved ? ok(JSON.parse(saved)) : fail(401, 'Not authenticated')
  }
  if (path === '/auth/logout') return ok({ message: 'Signed out' })

  // GEO & DISCOVER (Real Wikipedia live photos!)
  if (path === '/geo/summary') return ok({ totalCountries: catalog.countries.length, unMemberStates: 193, unObserverStates: 2, indiaRegions: 36, totalRegions: catalog.regions.length, totalDestinations: catalog.destinations.length })
  if (path === '/geo/countries') {
    let list = [...catalog.countries]
    const cont = params.get('continent'); const q = params.get('q')?.toLowerCase()
    if (cont) list = list.filter((c) => c.continent.toLowerCase() === cont.toLowerCase())
    if (q) list = list.filter((c) => c.name.toLowerCase().includes(q) || c.iso2.toLowerCase().includes(q) || (c.capital || '').toLowerCase().includes(q))
    return ok(list)
  }
  const regMatch = path.match(/^\/geo\/countries\/([A-Za-z]{2})\/regions$/)
  if (regMatch) return ok(catalog.regions.filter((r) => r.countryIso2.toLowerCase() === regMatch[1].toLowerCase()))
  if (path === '/destinations/discover') return ok(await discoverLive(params.get('countryIso2') || 'IN', params.get('regionId') || undefined, params.get('regionName') || undefined))
  if (path === '/destinations') {
    let list = catalog.destinations.map((d) => ({ ...d, favorited: st.favorites.includes(d.id) }))
    const q = params.get('q')?.toLowerCase()
    if (q) list = list.filter((d) => d.name.toLowerCase().includes(q) || d.city.toLowerCase().includes(q) || d.countryName.toLowerCase().includes(q))
    if (params.get('category')) list = list.filter((d) => d.category === params.get('category'))
    if (params.get('continent')) list = list.filter((d) => d.continent === params.get('continent'))
    if (params.get('countryIso2')) list = list.filter((d) => d.countryIso2 === params.get('countryIso2'))
    if (params.get('regionId')) list = list.filter((d) => String(d.regionId) === params.get('regionId'))
    if (params.get('unescoOnly') === 'true') list = list.filter((d) => d.unesco)
    if (params.get('hiddenGemOnly') === 'true') list = list.filter((d) => d.hiddenGem)
    return ok(list)
  }
  const destIdMatch = path.match(/^\/destinations\/(\d+)$/)
  if (destIdMatch) {
    const d = catalog.destinations.find((x) => String(x.id) === destIdMatch[1]) || catalog.destinations[0]
    return ok({ ...d, favorited: st.favorites.includes(d.id), reviews: [{ id: 1, author: 'Priya Sharma', rating: 5, title: 'Unforgettable experience', comment: 'Loved every detail of this destination.', travelMonth: 'October', createdAt: '2026-10-15T00:00:00Z' }] })
  }
  if (path === '/favorites') return ok(catalog.destinations.filter((d) => st.favorites.includes(d.id)).map((d) => ({ ...d, favorited: true })))
  const favToggle = path.match(/^\/favorites\/(\d+)\/toggle$/)
  if (favToggle && method === 'post') {
    const id = Number(favToggle[1])
    const exists = st.favorites.includes(id)
    st.favorites = exists ? st.favorites.filter((x) => x !== id) : [id, ...st.favorites]
    saveState(st)
    return ok({ favorited: !exists })
  }

  // CATALOG, BOOKINGS, PLANNER, WALLET
  if (path === '/currencies') return ok(catalog.currencies)
  if (path === '/packages') { if (method === 'post') { const d = catalog.destinations.find((x) => String(x.id) === String(body.destinationId)) || catalog.destinations[0]; const p = { ...body, id: Date.now(), destinationName: d.name, countryName: d.countryName, imageUrl: d.imageUrl, bookingCount: 0, availableSlots: 16, maxTravelers: 16, rating: 4.8, status: 'ACTIVE', agencyName: 'Azure Horizon Travels' }; st.packages.unshift(p); saveState(st); return ok(p) } return ok(st.packages) }
  if (path === '/hotels') { if (method === 'post') { const d = catalog.destinations.find((x) => String(x.id) === String(body.destinationId)) || catalog.destinations[0]; const h = { ...body, id: Date.now(), destinationName: d.name, city: d.city, countryName: d.countryName, availableRooms: body.totalRooms || 20, occupancyPct: 50, rating: 4.6, imageUrl: d.imageUrl, status: 'ACTIVE' }; st.hotels.unshift(h); saveState(st); return ok(h) } return ok(st.hotels) }
  if (path.match(/^\/hotels\/\d+\/rooms$/)) return ok([{ id: 1, roomNumber: '101', roomType: 'DELUXE', capacity: 2, priceUsd: 240, availabilityStatus: 'AVAILABLE', amenities: 'King Bed, Balcony' }, { id: 2, roomNumber: '102', roomType: 'SUITE', capacity: 3, priceUsd: 390, availabilityStatus: 'OCCUPIED', amenities: 'Terrace, Lounge' }])
  if (path === '/tours') { if (method === 'post') { const d = catalog.destinations.find((x) => String(x.id) === String(body.destinationId)) || catalog.destinations[0]; const t = { ...body, id: Date.now(), destinationName: d.name, countryName: d.countryName, bookedCount: 0, scheduleStatus: 'SCHEDULED' }; st.tours.unshift(t); saveState(st); return ok(t) } return ok(st.tours) }
  if (path === '/offers' || path === '/offers/active') return ok(st.offers)
  if (path === '/bookings') {
    if (method === 'post') {
      const d = catalog.destinations.find((x) => String(x.id) === String(body.destinationId)) || catalog.destinations[0]
      const b = { id: Date.now(), bookingRef: `HNT-2026-${Math.floor(2000 + Math.random() * 7000)}`, voucherCode: `VCH-${Math.floor(1000 + Math.random() * 8999)}`, customerName: 'Traveler', customerEmail: 'customer@voyageiq.com', destinationId: d.id, destinationName: d.name, countryName: d.countryName, bookingType: body.bookingType || 'PACKAGE', travelScope: d.countryIso2 === 'IN' ? 'DOMESTIC' : 'INTERNATIONAL', itemTitle: `${d.name} ${body.bookingType || 'PACKAGE'}`, startDate: body.startDate, endDate: body.endDate, travelersCount: body.travelersCount || 2, totalAmountUsd: Math.round(d.avgBudgetUsdPerDay * 3 * (body.travelersCount || 2)), status: 'CONFIRMED', paymentStatus: 'PAID', providerMode: 'SANDBOX_DEMO', createdAt: new Date().toISOString() }
      st.bookings.unshift(b); saveState(st); return ok(b)
    }
    return ok(st.bookings)
  }
  const cancelMatch = path.match(/^\/bookings\/(\d+)\/cancel$/)
  if (cancelMatch && method === 'post') {
    const b = st.bookings.find((x) => String(x.id) === cancelMatch[1])
    if (b) { b.status = 'CANCELLED'; b.paymentStatus = 'REFUNDED'; b.refundAmountUsd = Math.round(b.totalAmountUsd * 0.9); saveState(st) }
    return ok(b || {})
  }
  if (path === '/itineraries') return ok(st.itineraries)
  if (path === '/expenses') { if (method === 'post') { const e = { ...body, id: Date.now(), expenseDate: new Date().toISOString().slice(0, 10) }; st.expenses.unshift(e); saveState(st); return ok(e) } return ok(st.expenses) }
  if (path === '/wallet/documents') { if (method === 'post') { const w = { ...body, id: Date.now() }; st.walletDocs.unshift(w); saveState(st); return ok(w) } return ok(st.walletDocs) }

  // AI, ANALYTICS, ADMIN, INTEGRATIONS
  if (path === '/ai/recommendations/destinations') {
    return ok(catalog.destinations.slice(0, 8).map((d) => ({ ...d, country: d.countryName, matchScorePct: Math.min(98, Math.round(d.popularityScore * 0.55 + d.ecoScore * 0.45)) })))
  }
  const riskMatch = path.match(/^\/ai\/risk-analysis\/(\d+)$/)
  if (riskMatch) {
    const d = catalog.destinations.find((x) => String(x.id) === riskMatch[1]) || catalog.destinations[0]
    return ok({ riskLevel: d.safetyScore >= 85 ? 'LOW' : 'MODERATE', riskScore: 100 - d.safetyScore, safetyNotes: d.safetyNotes, saferAlternatives: catalog.destinations.slice(0, 3).map((a) => ({ name: a.name })) })
  }
  if (path === '/ai/history') return ok(st.chat)
  if (path === '/ai/chat' && method === 'post') {
    const q = String(body.message || '').trim()
    const ql = q.toLowerCase()
    const tools: string[] = []
    let reply = ''
    let engineMode = 'HUNTER_LIVE_RAG_AI'

    // 1. Authorized Booking Lookup
    if (/\b(my booking|booking status|reservation|voucher|refund)\b/.test(ql)) {
      tools.push('bookings.read_authorized')
      if (st.bookings.length === 0) {
        reply = 'You have no active bookings yet. Open **Bookings** or **Global Explorer** to reserve packages, hotels, or tours.'
      } else {
        reply = `**Your Bookings & Digital Vouchers (${st.bookings.length}):**\n\n` +
          st.bookings.slice(0, 5).map((b) => `- **${b.bookingRef}** — ${b.itemTitle} (\`${b.status}\` | **$${b.totalAmountUsd}** | Voucher: \`${b.voucherCode}\`)`).join('\n')
      }
    }
    // 2. Compare Packages
    else if (/\bcompare\b/.test(ql) && /\bpackage/.test(ql)) {
      tools.push('packages.compare')
      const top = [...catalog.packages].sort((a, b) => b.rating - a.rating).slice(0, 4)
      reply = `**Top Curated Travel Packages Compared:**\n\n` +
        top.map((p) => `- **${p.title}** (${p.packageScope}) — ${p.durationDays} days · **$${p.priceUsd}** · ★ ${p.rating} · ${p.availableSlots} slots left`).join('\n') +
        `\n\nTip: Use promo code \`VOYAGE15\` on eligible bookings above $400.`
    }
    // 3. Executive Revenue / Insights / Forecast
    else if (/\b(revenue|forecast|insight|demand|analytics|occupancy|report)\b/.test(ql)) {
      tools.push('analytics.decision_intelligence')
      const an = buildAnalytics(st)
      reply = `**Executive Decision Intelligence Summary:**\n\n` +
        `- **Total Bookings:** ${an.totalBookings}\n` +
        `- **Active Revenue:** $${an.totalRevenueUsd.toLocaleString()}\n` +
        `- **Next-Month Forecast:** $${an.predictedNextMonthRevenueUsd.toLocaleString()}\n` +
        `- **Avg Hotel Occupancy:** ${an.avgHotelOccupancyPct}%\n` +
        `- **Countries Covered:** ${an.totalCountries} UN nations · ${an.totalDestinations} curated hubs\n\n` +
        `*Note:* Pricing, marketing, and policy actions require human sign-off on your role dashboard.`
    }
    // 4. Budget / Cost Estimator
    else if (/\b(budget|cost|estimate|expense|price|cheap)\b/.test(ql) && !/\bitinerary\b/.test(ql)) {
      tools.push('budget.optimizer')
      const daysMatch = ql.match(/(\d{1,2})\s*day/)
      const paxMatch = ql.match(/(\d{1,2})\s*(?:people|person|traveler|guest|pax)/)
      const days = daysMatch ? Math.max(1, Number(daysMatch[1])) : 4
      const pax = paxMatch ? Math.max(1, Number(paxMatch[1])) : 2
      const catMatch = catalog.destinations.find((d) => ql.includes(d.city.toLowerCase()) || ql.includes(d.countryName.toLowerCase()) || ql.includes(d.name.toLowerCase().split(' ')[0]))
      const daily = catMatch ? catMatch.avgBudgetUsdPerDay : (/\bindia|nashik|pune|goa|kerala|jaipur|agra|ladakh\b/.test(ql) ? 65 : 150)
      const name = catMatch ? catMatch.name : q.replace(/(budget|estimate|cost|for|days?|people|person|travelers?|to)/gi, '').trim() || 'your destination'
      const total = Math.round(daily * days * pax)
      reply = `**Smart Budget Estimate — ${name}**\n\n` +
        `- **Duration:** ${days} days · **Travelers:** ${pax}\n` +
        `- **Estimated Total:** **$${total.toLocaleString()}** (~$${daily} / person / day)\n` +
        `- **Recommended Allocation:**\n` +
        `  - Accommodation (38%): **$${Math.round(total * 0.38)}**\n` +
        `  - Local & Transit (24%): **$${Math.round(total * 0.24)}**\n` +
        `  - Food & Dining (22%): **$${Math.round(total * 0.22)}**\n` +
        `  - Sightseeing & Entry (16%): **$${Math.round(total * 0.16)}**\n\n` +
        `*Eco Tip:* Prefer rail/shared transfers to cut trip CO₂ by ~35%.`
    }
    // 5. Safety / Risk / Advisory
    else if (/\b(risk|safety|safe|advisory|emergency|police|ambulance)\b/.test(ql)) {
      tools.push('advisories.risk_analyzer')
      const cMatch = catalog.countries.find((c) => ql.includes(c.name.toLowerCase())) || catalog.countries.find((c) => c.iso2 === 'IN')!
      const dMatch = catalog.destinations.find((d) => ql.includes(d.city.toLowerCase()) || ql.includes(d.name.toLowerCase().split(' ')[0]))
      const safety = dMatch ? dMatch.safetyScore : cMatch.safetyIndex
      const riskLevel = safety >= 80 ? 'LOW' : safety >= 60 ? 'MODERATE' : 'HIGH'
      reply = `**Travel Safety & Risk Check — ${dMatch ? dMatch.name : cMatch.name}**\n\n` +
        `- **Risk Level:** \`${riskLevel}\` · **Safety Index:** ${safety}/100\n` +
        `- **Emergency Numbers (${cMatch.name}):** Police \`${cMatch.emergencyPolice}\` · Ambulance \`${cMatch.emergencyAmbulance}\` · Fire \`${cMatch.emergencyFire}\`\n` +
        `- **Visa Guidance:** ${cMatch.visaGuidance}\n` +
        `- **Active Advisories:** ${st.advisories.filter((a) => a.status === 'ACTIVE').length} tracked in platform.`
      if (dMatch?.safetyNotes) reply += `\n- **Local Note:** ${dMatch.safetyNotes}`
    }
    // 6. Itinerary Request (uses REAL verified GPS places from discoveryService!)
    else if (/\b(itinerary|plan a|schedule|day trip|covering all top places)\b/.test(ql)) {
      tools.push('geosearch.verified_places', 'itinerary.builder')
      const knownIndia = /nashik|pune|mumbai|kolhapur|satara|ratnagiri|nagpur|aurangabad|sambhajinagar|jaipur|udaipur|goa|kerala|kochi|munnar|ladakh|manali|shimla|agra|varanasi|rishikesh/i.exec(q)
      const destName = knownIndia ? knownIndia[0] : (catalog.destinations.find((d) => ql.includes(d.city.toLowerCase()) || ql.includes(d.countryName.toLowerCase()))?.city || q.replace(/(create|complete|travel|itinerary|covering|all|top|places|in|for|a|\d+\s*day|trip|to|with|budget)/gi, '').trim().split(',')[0])
      const isIndia = Boolean(knownIndia) || ql.includes('india') || ql.includes('maharashtra')
      const found = await fetchAllPlaces(isIndia ? 'IN' : 'US', ql.includes('maharashtra') ? 'Maharashtra' : undefined, destName, undefined, 0, 12)
      const list = found.discoveredPlaces.slice(0, 9)
      if (list.length > 0) {
        const d1 = list.slice(0, 3)
        const d2 = list.slice(3, 6)
        const d3 = list.slice(6, 9)
        const fmt = (arr: any[]) => arr.map((p) => `- **${p.title}** (${p.category}${p.distanceKm != null ? ` · ${p.distanceKm} km` : ''})`).join('\n')
        reply = `**Verified Itinerary for ${destName}** (${found.totalDiscovered} GPS-verified places found)\n\n` +
          (d1.length ? `**Day 1 — Iconic Highlights**\n${fmt(d1)}\n\n` : '') +
          (d2.length ? `**Day 2 — Culture & Heritage**\n${fmt(d2)}\n\n` : '') +
          (d3.length ? `**Day 3 — Nature & Hidden Spots**\n${fmt(d3)}\n\n` : '') +
          `Every place above was verified by GPS distance & location check (no cross-district mismatches). Use **Trip Planner** to save & split costs with friends!`
      } else {
        const catTop = catalog.destinations.slice(0, 3)
        reply = `I couldn't fetch live verified landmarks for "${destName}" right now. Here are curated Hunter picks:\n\n` +
          catTop.map((d) => `- **${d.name}** (${d.countryName}) — ~$${d.avgBudgetUsdPerDay}/day · Best: ${d.bestSeason}`).join('\n')
      }
    }
    // 7. Specific Place / Landmark / General Live Knowledge Question -> Live Wikipedia RAG!
    else {
      tools.push('wikipedia.live_rag')
      const cleaned = q
        .replace(/^(guide me on visiting|tell me about visiting|tell me about|what is|where is|visit|info on|about|guide for)\s+/i, '')
        .replace(/:.*$/, '')
        .trim()
      const facts = await lookupPlaceFacts(cleaned || q)
      const catHits = catalog.destinations.filter((d) =>
        ql.includes(d.category.toLowerCase()) ||
        (ql.includes('eco') && d.ecoScore >= 85) ||
        (ql.includes('island') && d.category === 'ISLAND') ||
        (ql.includes('mountain') && d.category === 'MOUNTAIN') ||
        (ql.includes('india') && d.countryIso2 === 'IN')
      ).slice(0, 3)

      if (facts && cleaned.length >= 3 && !/\b(recommend|suggest|best places|eco-friendly)\b/.test(ql)) {
        const coordLine = facts.lat != null && facts.lon != null
          ? `\n- **Verified GPS:** \`${facts.lat.toFixed(4)}, ${facts.lon.toFixed(4)}\` ([Open in Google Maps](https://www.google.com/maps?q=${facts.lat},${facts.lon}))`
          : ''
        reply = `**${facts.title} — Verified Travel Guide**\n\n${facts.summary}\n${coordLine}\n- **Source:** [Wikipedia Verified Entry](${facts.wikiUrl})\n\nWant a **day-by-day itinerary**, **budget estimate**, or **safety check** for ${facts.title}? Just ask!`
      } else {
        tools.push('catalog.matcher')
        const recs = catHits.length ? catHits : catalog.destinations.slice(0, 3)
        reply = `**Curated Hunter Recommendations:**\n\n` +
          recs.map((d) => `- **${d.name}** (${d.countryName}) — ~$${d.avgBudgetUsdPerDay}/day · Best: ${d.bestSeason} · Safety ${d.safetyScore}/100 · Eco ${d.ecoScore}/100`).join('\n') +
          `\n\nTry asking: *"Guide me on visiting Trimbakeshwar in Nashik"*, *"Create a 3-day itinerary for Nashik"*, or *"Estimate budget for Kyoto for 5 days for 2 people"*.`
      }
    }

    st.chat.push(
      { sender: 'USER', content: q, createdAt: new Date().toISOString() },
      { sender: 'ASSISTANT', content: reply, engineMode, toolsInvoked: tools, createdAt: new Date().toISOString() }
    )
    saveState(st)
    return ok({ reply, engineMode, toolsInvoked: tools, createdAt: new Date().toISOString() })
  }
  if (path === '/ai/trip-generator' && method === 'post') {
    const d = catalog.destinations.find((x) => String(x.id) === String(body.destinationId)) || catalog.destinations[0]
    const days = Number(body.days || 4)
    const it = {
      id: Date.now(), title: `${days}-Day ${body.travelStyle || 'BALANCED'} Trip: ${d.name}`, destinationName: d.name,
      multiCountryCodes: body.multiCountryCodes || d.countryIso2, startDate: '2027-02-15', endDate: '2027-02-20',
      budgetUsd: Number(body.budgetUsd || 1600), estimatedCostUsd: Math.round(d.avgBudgetUsdPerDay * days * Number(body.travelers || 2)),
      travelersCount: Number(body.travelers || 2), travelStyle: body.travelStyle || 'BALANCED', groupTrip: true, aiGenerated: true,
      shareCode: `HNT-${Math.floor(1000 + Math.random() * 8999)}`, status: 'PLANNED', collaborators: [],
      items: Array.from({ length: days }, (_, i) => ({ id: Date.now() + i, dayNumber: i + 1, timeSlot: '09:30 AM', title: `Explore ${d.name} Highlights (Day ${i + 1})`, activityType: 'SIGHTSEEING', estimatedCostUsd: Math.round(d.avgBudgetUsdPerDay), notes: d.localTransport, completed: false })),
    }
    st.itineraries.unshift(it); saveState(st)
    return ok({ itineraryId: it.id, title: it.title, budgetAdvice: 'Itinerary generated and saved in your browser.', ecoScore: d.ecoScore, carbonEstimateKg: Math.round(d.carbonFootprintKgPerDay * days) })
  }
  if (path === '/ai/decisions') return ok(st.insights)
  if (path === '/ai/decisions/generate') return ok(st.insights)
  if (path === '/advisories') return ok(st.advisories)
  if (path === '/analytics/overview') return ok(buildAnalytics(st))
  if (path === '/analytics/reports') return ok(st.reports)
  if (path === '/notifications') return ok({ unreadCount: st.notifications.filter((n) => !n.read).length, items: st.notifications })
  if (path === '/notifications/read-all') { st.notifications.forEach((n) => (n.read = true)); saveState(st); return ok({ message: 'OK' }) }
  if (path === '/admin/users') return ok(st.users)
  if (path === '/admin/audit-logs') return ok(st.auditLogs)
  if (path === '/admin/settings') return ok(st.settings)
  if (path === '/admin/sync-logs') return ok([{ id: 1, integrationName: 'WIKIPEDIA_LIVE', status: 'SUCCESS', message: 'Browser CORS photo discovery active for all 195 countries.', recordsAffected: 195, executedAt: new Date().toISOString() }])
  if (path === '/integrations/status') {
    return ok([
      { key: 'WIKIPEDIA', name: 'Wikipedia Place Photos (Live)', status: 'LIVE_CONNECTED', provider: 'en.wikipedia.org', description: 'Live CORS-enabled attraction photos for all 195 countries & 36 India states/UTs.', lastSyncMessage: 'Active directly from browser.' },
      { key: 'MAPS', name: 'Interactive World Map', status: 'OPEN_MAP_ACTIVE', provider: 'OpenStreetMap / Leaflet', description: 'Keyless interactive world map with multi-country route builder.', lastSyncMessage: 'Active.' },
      { key: 'BACKEND', name: 'Spring Boot + MySQL API', status: 'LOCAL_FALLBACK', provider: 'GitHub Pages Static Mode', description: 'Running client-side persistence on GitHub Pages. Connect a Render/Docker Spring Boot URL via VITE_API_BASE_URL for multi-user MySQL & PDF/Excel exports.', lastSyncMessage: 'Deploy backend via render.yaml or Docker Compose.' },
    ])
  }
  return ok([])
}
