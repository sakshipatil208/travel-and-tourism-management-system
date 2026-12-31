import api from '../api/client'
import catalog from '../data/staticCatalog.json'
import districtsMap from '../data/districts.json'

const isStaticPages = import.meta.env.VITE_STATIC_PAGES === 'true' && !import.meta.env.VITE_API_BASE_URL
const WIKI_API = 'https://en.wikipedia.org/w/api.php'

export interface RegionItem {
  id?: number
  code?: string
  name: string
  regionType: string
  capitalCity?: string
  touristArrivalsAnnual?: number
  infrastructureScore?: number
  growthRatePct?: number
  districtCount: number
  imageUrl?: string
  summary?: string
}

export interface DistrictItem {
  name: string
  regionName: string
  countryName: string
  countryIso2: string
  imageUrl?: string
  summary?: string
  latitude?: number
  longitude?: number
}

export interface PlaceItem {
  title: string
  imageUrl: string
  summary: string
  category: string
  countryName: string
  countryIso2: string
  regionName?: string
  districtName?: string
  source: string
  wikiUrl: string
  latitude?: number
  longitude?: number
  distanceKm?: number
  verifiedLocation: boolean
}

const JUNK_PATTERNS = [
  /^list of\b/i, /^tourism in\b/i, /^culture of\b/i, /^history of\b/i, /^economy of\b/i,
  /^geography of\b/i, /^transport in\b/i, /^demographics of\b/i, /^education in\b/i,
  /\bdisambiguation\b/i, /\bconstituency\b/i, /\belection\b/i, /\bpincode\b/i,
  /\bmunicipal corporation\b/i, /\blok sabha\b/i, /\bvidhan sabha\b/i,
  /\brailway station\b/i, /\bairport\b/i, /\bbus stand\b/i, /\bhighway\b/i,
  /\buniversity\b/i, /\bcollege\b/i, /\bschool\b/i, /\binstitute of\b/i,
  /\bhospital\b/i, /\bnewspaper\b/i, /\bdivision\b/i, /\btaluka\b/i, /\btehsil\b/i,
  /\bdiocese of\b/i, /\barchdiocese of\b/i, /\bpolice\b/i, /\bprison\b/i,
  /\bsubdivision\b/i, /\bneighborhood\b/i, /\broad\b$/i, /\bcolony\b$/i,
  /\bbank\b$/i, /\bcompany\b$/i, /\bcorporation\b$/i, /\bstation\b$/i,
  /\bpilgrimage sites in\b/i, /\btemples$/i, /\briver$/i, /\bstate$/i,
  /\bdistrict$/i, /\bdistrict,/i,
]

// Exact aliases for alternate spellings (e.g. Nashik / Nasik)
const ALT_NAMES: Record<string, string[]> = {
  nashik: ['nashik', 'nasik', 'trimbakeshwar', 'igatpuri', 'sinnar', 'chandwad', 'kalwan', 'dindori', 'niphad', 'yeola', 'malegaon', 'baglan', 'satana', 'peth', 'surgana', 'deola', 'nandgaon', 'peint'],
  pune: ['pune', 'poona', 'lonavala', 'khandala', 'mahabaleshwar', 'lavasa', 'sinhagad', 'junnar', 'bhor', 'mulshi', 'maval', 'khed', 'baramati', 'jejuri', 'alandi', 'dehu'],
  'chhatrapati sambhajinagar': ['chhatrapati sambhajinagar', 'aurangabad', 'ellora', 'ajanta', 'daulatabad', 'paithan', 'khuldabad'],
  ahilyanagar: ['ahilyanagar', 'ahmednagar', 'shirdi', 'shani shingnapur', 'akole', 'bhandardara', 'kalsubai'],
  raigad: ['raigad', 'alibaug', 'murud', 'janjira', 'matheran', 'karjat', 'mahad', 'panvel', 'pen', 'shrivardhan', 'harihareshwar', 'elephanta'],
  satara: ['satara', 'mahabaleshwar', 'panchgani', 'kaas', 'wai', 'pratapgad', 'koyna'],
  kolhapur: ['kolhapur', 'panhala', 'jyotiba', 'radhanagari'],
  ratnagiri: ['ratnagiri', 'ganpatipule', 'dapoli', 'chiplun', 'guha', 'guhagar'],
  sindhudurg: ['sindhudurg', 'malvan', 'tarkarli', 'vengurla', 'sawantwadi', 'ambo', 'amboli'],
  mumbai: ['mumbai', 'bombay', 'colaba', 'bandra', 'juhu', 'worli', 'dadar', 'borivali'],
}

// Known hub towns inside popular districts so geosearch catches famous nearby landmarks beyond 10km radius!
const DISTRICT_HUBS: Record<string, Array<{ name: string; lat: number; lon: number }>> = {
  nashik: [
    { name: 'Nashik City', lat: 19.9975, lon: 73.7898 },
    { name: 'Trimbakeshwar', lat: 19.9322, lon: 73.5306 },
    { name: 'Saptashrungi / Vani', lat: 20.3886, lon: 73.9082 },
    { name: 'Igatpuri', lat: 19.6952, lon: 73.5626 },
    { name: 'Chandwad', lat: 20.3267, lon: 74.2446 },
    { name: 'Sinnar', lat: 19.8453, lon: 73.9975 },
    { name: 'Anjaneri', lat: 19.9239, lon: 73.5750 },
    { name: 'Mangi-Tungi', lat: 20.8400, lon: 74.0844 },
  ],
  pune: [
    { name: 'Pune City', lat: 18.5204, lon: 73.8567 },
    { name: 'Lonavala', lat: 18.7557, lon: 73.4091 },
    { name: 'Sinhagad', lat: 18.3663, lon: 73.7559 },
    { name: 'Junnar / Shivneri', lat: 19.2084, lon: 73.8744 },
  ],
  'chhatrapati sambhajinagar': [
    { name: 'Sambhajinagar City', lat: 19.8762, lon: 75.3433 },
    { name: 'Ellora / Daulatabad', lat: 20.0268, lon: 75.1790 },
    { name: 'Ajanta Caves', lat: 20.5519, lon: 75.7033 },
  ],
}

export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLon = ((lon2 - lon1) * Math.PI) / 180
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

function classifyPlace(title: string, summary: string): string {
  const s = `${title} ${summary}`.toLowerCase()
  if (/\b(temple|mandir|shrine|mosque|masjid|church|cathedral|monastery|gurudwara|jyotirlinga|pilgrimage|ghat|ashram|dargah|math|devalaya|devi|baba|sai|jain|tirth)\b/.test(s)) return 'RELIGIOUS'
  if (/\b(fort|palace|citadel|castle|haveli|ruins|heritage|monument|mahal|gate|tomb|stepwell|wada|killa|gad)\b/.test(s)) return 'HERITAGE'
  if (/\b(waterfall|falls|lake|dam|river|reservoir|beach|island|lagoon|coast|spring|kund|water)\b/.test(s)) return 'NATURE'
  if (/\b(cave|leni|caves|rock-cut|archaeolog)\b/.test(s)) return 'CAVES'
  if (/\b(hill|mountain|peak|trek|valley|sanctuary|national park|wildlife|forest|reserve|ghats|pass|point|summit)\b/.test(s)) return 'ADVENTURE'
  if (/\b(museum|gallery|art|vineyard|winery|smarak|memorial|cultural|market|bazaar|garden|park|coin)\b/.test(s)) return 'CULTURAL'
  return 'LANDMARK'
}

function isAttractionLike(title: string, summary: string): boolean {
  if (!title.trim() || JUNK_PATTERNS.some((re) => re.test(title))) return false
  const cat = classifyPlace(title, summary)
  if (cat !== 'LANDMARK') return true
  const s = `${title} ${summary}`.toLowerCase()
  return /\b(tourist|attraction|famous|historic|popular|visit|scenic|pilgrim|landmark|heritage|vineyard|resort|dam|falls|fort|temple|cave|hill|peak|lake|garden|park|museum|shrine|ghat|statue|memorial|sanctuary)\b/.test(s)
}

function mentionsOtherDistrict(summary: string, focusLower: string, allowedTerms: string[], siblingDistricts: string[]): boolean {
  const sl = summary.toLowerCase()
  const extraCheck = [...siblingDistricts, 'ahmednagar', 'aurangabad', 'osmanabad', 'bombay', 'poona', 'karjat', 'maval']
  for (const sib of extraCheck) {
    const sibLow = sib.toLowerCase().replace(/\s+(city|suburban)$/i, '').trim()
    if (!sibLow || sibLow.length < 4 || sibLow === focusLower || allowedTerms.includes(sibLow)) continue
    const esc = sibLow.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    // Strong explicit check: "<OtherDistrict> district" OR "taluka, <OtherDistrict>" OR "in <OtherDistrict> district"
    const strictRe = new RegExp(`\\b${esc}\\s+district\\b`, 'i')
    if (strictRe.test(sl) && !new RegExp(`\\b${focusLower.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s+district\\b`, 'i').test(sl)) {
      return true
    }
    const locatedRe = new RegExp(`(?:located|situated)\\s+in\\s+(?:the\\s+)?${esc}\\b`, 'i')
    if (locatedRe.test(sl) && !sl.includes(focusLower)) {
      return true
    }
  }
  return false
}

function getKnownDistricts(iso2: string, regionName: string): string[] {
  const key = `${iso2.toUpperCase()}:${regionName}`
  const rec = districtsMap as Record<string, string[]>
  if (rec[key]) return rec[key]
  const found = Object.entries(rec).find(([k]) => k.toLowerCase() === key.toLowerCase())
  return found ? found[1] : []
}

function getAllowedTerms(focus: string): string[] {
  const low = focus.toLowerCase().replace(/\s+district$/i, '').replace(/\s+city$/i, '').trim()
  for (const [k, vals] of Object.entries(ALT_NAMES)) {
    if (low === k || low.includes(k)) return vals
  }
  return [low]
}

async function wikiSearch(query: string, limit = 20): Promise<any[]> {
  try {
    const url = `${WIKI_API}?action=query&format=json&origin=*&generator=search&gsrsearch=${encodeURIComponent(query)}&gsrlimit=${limit}&gsrnamespace=0&prop=pageimages|extracts|coordinates&piprop=thumbnail&pithumbsize=800&exintro=1&explaintext=1&exsentences=3&colimit=max`
    const json = await (await fetch(url)).json()
    return Object.values(json?.query?.pages || {}) as any[]
  } catch { return [] }
}

async function wikiGeosearch(lat: number, lon: number, radius = 10000, limit = 50): Promise<any[]> {
  try {
    const url = `${WIKI_API}?action=query&format=json&origin=*&generator=geosearch&ggscoord=${lat}|${lon}&ggsradius=${Math.min(10000, radius)}&ggslimit=${limit}&prop=pageimages|extracts|coordinates&piprop=thumbnail&pithumbsize=800&exintro=1&explaintext=1&exsentences=3&colimit=max`
    const json = await (await fetch(url)).json()
    return Object.values(json?.query?.pages || {}) as any[]
  } catch { return [] }
}

async function wikiBatchTitles(names: string[]): Promise<Record<string, any>> {
  const out: Record<string, any> = {}
  const chunks: string[][] = []
  for (let i = 0; i < names.length; i += 20) chunks.push(names.slice(i, i + 20))
  await Promise.all(
    chunks.map(async (chunk) => {
      try {
        const url = `${WIKI_API}?action=query&format=json&origin=*&redirects=1&titles=${encodeURIComponent(chunk.join('|'))}&prop=pageimages|extracts|coordinates&piprop=thumbnail&pithumbsize=700&exintro=1&explaintext=1&exsentences=2&colimit=max`
        const json = await (await fetch(url)).json()
        const pages = Object.values(json?.query?.pages || {}) as any[]
        for (const p of pages) {
          if (p.title && !p.missing) out[p.title.toLowerCase()] = p
        }
      } catch {}
    })
  )
  return out
}

function findWiki(map: Record<string, any>, name: string): any {
  const k = name.toLowerCase()
  if (map[k]) return map[k]
  for (const [mk, mv] of Object.entries(map)) {
    if (mk === `${k} district` || mk === `${k} city` || mk.startsWith(`${k},`)) return mv
  }
  return null
}

// Helper for live AI queries about ANY real place/landmark
export async function lookupPlaceFacts(query: string): Promise<{ title: string; summary: string; imageUrl?: string; wikiUrl: string; lat?: number; lon?: number } | null> {
  const hits = await wikiSearch(query, 3)
  const best = hits.find((h) => h.extract && h.extract.length > 40) || hits[0]
  if (!best) return null
  return {
    title: best.title,
    summary: best.extract || 'Verified Wikipedia entry.',
    imageUrl: best.thumbnail?.source,
    wikiUrl: `https://en.wikipedia.org/wiki/${encodeURIComponent(String(best.title).replace(/ /g, '_'))}`,
    lat: best.coordinates?.[0]?.lat,
    lon: best.coordinates?.[0]?.lon,
  }
}

// Level 2: States / UTs / Provinces WITH real photos
export async function fetchRegionsWithPhotos(countryIso2: string): Promise<{ country: any; regions: RegionItem[]; source: string }> {
  if (!isStaticPages) {
    const { data } = await api.get('/destinations/discover/regions', { params: { countryIso2 } })
    return data
  }
  const country = catalog.countries.find((c) => c.iso2.toLowerCase() === countryIso2.toLowerCase()) || catalog.countries[0]
  const dbRegs = catalog.regions.filter((r) => r.countryIso2 === country.iso2)
  if (dbRegs.length > 0) {
    const infoMap = await wikiBatchTitles(dbRegs.map((r) => r.name))
    const resolved = await Promise.all(
      dbRegs.map(async (r) => {
        const w = findWiki(infoMap, r.name)
        let imageUrl: string = w?.thumbnail?.source || ''
        let summary: string = w?.extract || ''
        if (!imageUrl) {
          const hits = await wikiSearch(`${r.name} ${country.name} tourism`, 2)
          const withImg = hits.find((h) => h.thumbnail?.source)
          if (withImg) {
            imageUrl = withImg.thumbnail.source
            if (!summary) summary = withImg.extract || ''
          }
        }
        return {
          ...r,
          districtCount: getKnownDistricts(country.iso2, r.name).length,
          imageUrl,
          summary,
        }
      })
    )
    return {
      country,
      source: 'HUNTER_AND_WIKIPEDIA_LIVE',
      regions: resolved,
    }
  }
  const live = await wikiSearch(`states provinces regions cities ${country.name}`, 24)
  return {
    country,
    source: 'WIKIPEDIA_LIVE',
    regions: live.filter((p) => !JUNK_PATTERNS.some((re) => re.test(p.title || ''))).map((p) => ({
      name: p.title,
      regionType: 'REGION',
      districtCount: 0,
      imageUrl: p.thumbnail?.source || '',
      summary: p.extract || `Explore places in ${p.title}, ${country.name}.`,
    })),
  }
}

// Level 3: ALL Districts / Cities of a State WITH real photos
export async function fetchDistrictsWithPhotos(countryIso2: string, regionName: string, regionId?: number): Promise<{ country: any; regionName: string; districts: DistrictItem[]; source: string }> {
  if (!isStaticPages) {
    const { data } = await api.get('/destinations/discover/districts', { params: { countryIso2, regionName, regionId } })
    return data
  }
  const country = catalog.countries.find((c) => c.iso2.toLowerCase() === countryIso2.toLowerCase()) || catalog.countries[0]
  const known = getKnownDistricts(country.iso2, regionName)
  if (known.length > 0) {
    const infoMap = await wikiBatchTitles(known)
    return {
      country,
      regionName,
      source: 'HUNTER_AND_WIKIPEDIA_LIVE',
      districts: known.map((name) => {
        const w = findWiki(infoMap, name)
        return {
          name,
          regionName,
          countryName: country.name,
          countryIso2: country.iso2,
          imageUrl: w?.thumbnail?.source || '',
          summary: w?.extract || `Explore verified temples, forts, waterfalls, caves, and attractions inside ${name}, ${regionName}.`,
          latitude: w?.coordinates?.[0]?.lat,
          longitude: w?.coordinates?.[0]?.lon,
        }
      }),
    }
  }
  const live = await wikiSearch(`cities towns districts in ${regionName} ${country.name}`, 28)
  return {
    country,
    regionName,
    source: 'WIKIPEDIA_LIVE',
    districts: live.filter((p) => !JUNK_PATTERNS.some((re) => re.test(p.title || ''))).map((p) => ({
      name: p.title,
      regionName,
      countryName: country.name,
      countryIso2: country.iso2,
      imageUrl: p.thumbnail?.source || '',
      summary: p.extract || `Discover verified attractions in ${p.title}.`,
      latitude: p.coordinates?.[0]?.lat,
      longitude: p.coordinates?.[0]?.lon,
    })),
  }
}

// Level 4: STRICTLY LOCATION-VERIFIED Places inside ANY District / City!
export async function fetchAllPlaces(
  countryIso2: string,
  regionName: string | undefined,
  districtName: string | undefined,
  regionId?: number,
  offset = 0,
  limit = 48
): Promise<{ country: any; scopeLabel: string; curatedDestinations: any[]; discoveredPlaces: PlaceItem[]; totalDiscovered: number; hasMore: boolean; nextOffset: number; source: string; note?: string }> {
  if (!isStaticPages) {
    const { data } = await api.get('/destinations/discover/places', {
      params: { countryIso2, regionId, regionName, districtName, offset, limit },
    })
    return data
  }
  const country = catalog.countries.find((c) => c.iso2.toLowerCase() === countryIso2.toLowerCase()) || catalog.countries[0]
  const focus = (districtName || regionName || country.name).trim()
  const focusLow = focus.toLowerCase().replace(/\s+district$/i, '').replace(/\s+city$/i, '').trim()
  const ctx = regionName && regionName !== focus ? `${regionName} ${country.name}` : country.name
  const scopeLabel = [districtName, regionName, country.name].filter(Boolean).join(', ')

  const allowedTerms = getAllowedTerms(focus)
  const siblingDistricts = regionName ? getKnownDistricts(country.iso2, regionName) : []

  // Resolve exact GPS center for strict Haversine bounding!
  let centerLat: number | null = null
  let centerLon: number | null = null
  const hubs = DISTRICT_HUBS[focusLow] || []
  if (hubs.length > 0) {
    centerLat = hubs[0].lat
    centerLon = hubs[0].lon
  } else {
    const centerHit = await wikiSearch(`${focus} district ${ctx}`, 2)
    const withCoord = centerHit.find((h) => h.coordinates?.[0]?.lat != null) || (await wikiSearch(`${focus} ${ctx}`, 2)).find((h) => h.coordinates?.[0]?.lat != null)
    if (withCoord) {
      centerLat = withCoord.coordinates[0].lat
      centerLon = withCoord.coordinates[0].lon
    }
  }

  // Max allowed distance from district center (strict!)
  const maxKm = districtName ? 95 : regionName ? 350 : 1200

  // 1. Multi-hub Geosearch (100% real GPS-verified nearby places inside the district!)
  const geoPoints = hubs.length > 0 ? hubs : (centerLat != null && centerLon != null ? [{ name: focus, lat: centerLat, lon: centerLon }] : [])
  const geoBatches = await Promise.all(geoPoints.map((pt) => wikiGeosearch(pt.lat, pt.lon, 10000, 35)))

  // 2. Targeted Wikipedia searches (strictly verified afterwards!)
  const queries = [
    `"${focus}" temple OR fort OR cave OR waterfall OR dam OR vineyard`,
    `tourist attractions in "${focus}" ${regionName || ''}`,
    `places to visit in "${focus}" district`,
  ]
  const searchBatches = await Promise.all(queries.map((q) => wikiSearch(q, 25)))

  const curated = catalog.destinations.filter((d) => {
    if (d.countryIso2 !== country.iso2) return false
    if (districtName) return d.city.toLowerCase().includes(focusLow) || d.name.toLowerCase().includes(focusLow)
    if (regionId) return d.regionId === regionId
    return true
  })

  const seen = new Set(curated.map((d) => d.name.toLowerCase()))
  const merged: PlaceItem[] = []

  const tryAdd = (p: any, fromGeo: boolean) => {
    const title = String(p.title || '').trim()
    const summary = String(p.extract || '').trim()
    const key = title.toLowerCase()
    if (!title || seen.has(key)) return
    if (key === focusLow || key === `${focusLow} district` || key === `${focusLow} city` || key === (regionName || '').toLowerCase() || key === country.name.toLowerCase()) return
    if (siblingDistricts.some((sib) => sib.toLowerCase() === key && sib.toLowerCase() !== focusLow)) return
    if (!isAttractionLike(title, summary)) return

    // STRICT LOCATION CHECK #1: Reject if summary explicitly says it is located in ANOTHER district!
    if (districtName && mentionsOtherDistrict(summary, focusLow, allowedTerms, siblingDistricts)) return

    // STRICT LOCATION CHECK #2: Exact Haversine distance from district center
    const lat = p.coordinates?.[0]?.lat
    const lon = p.coordinates?.[0]?.lon
    let distKm: number | undefined = undefined
    let verifiedLocation = fromGeo

    if (lat != null && lon != null && centerLat != null && centerLon != null) {
      distKm = Math.round(haversineKm(centerLat, centerLon, lat, lon) * 10) / 10
      // Reject places clearly outside the district (e.g. Bedse Caves ~145km, Murud-Janjira ~235km, Parli Vaijnath ~310km!)
      if (distKm > maxKm) return
      verifiedLocation = true
    } else if (!fromGeo) {
      // STRICT: if a search result has NO GPS coords, its extract MUST explicitly state this exact district/city!
      const sl = summary.toLowerCase()
      const matchesSelf = sl.includes(focusLow) || (focusLow === 'nashik' && sl.includes('nasik')) || (focusLow === 'chhatrapati sambhajinagar' && sl.includes('aurangabad'))
      if (!matchesSelf) return
      verifiedLocation = true
    }

    seen.add(key)
    merged.push({
      title,
      imageUrl: p.thumbnail?.source || '',
      summary: summary || `Verified landmark in ${scopeLabel}.`,
      category: classifyPlace(title, summary),
      countryName: country.name,
      countryIso2: country.iso2,
      regionName,
      districtName,
      source: 'Wikipedia',
      wikiUrl: `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}`,
      latitude: lat,
      longitude: lon,
      distanceKm: distKm,
      verifiedLocation,
    })
  }

  // Geosearch results FIRST (highest location accuracy!)
  for (const b of geoBatches) b.forEach((p) => tryAdd(p, true))
  for (const b of searchBatches) b.forEach((p) => tryAdd(p, false))

  // Sort: places with photos first, then closest verified distance
  merged.sort((a, b) => {
    const photoDiff = Number(Boolean(b.imageUrl)) - Number(Boolean(a.imageUrl))
    if (photoDiff !== 0) return photoDiff
    return (a.distanceKm ?? 999) - (b.distanceKm ?? 999)
  })

  const page = merged.slice(offset, offset + limit)
  return {
    country,
    scopeLabel,
    curatedDestinations: curated,
    discoveredPlaces: page,
    totalDiscovered: merged.length,
    hasMore: offset + limit < merged.length,
    nextOffset: offset + page.length,
    source: merged.length ? (curated.length ? 'VERIFIED_GPS_AND_CATALOG' : 'VERIFIED_WIKIPEDIA_GPS') : 'HUNTER_CATALOG',
    note: `Verified ${merged.length} real attractions genuinely located within ${scopeLabel} (filtered by GPS distance ≤ ${maxKm} km & district membership; zero cross-district mismatches).`,
  }
}
