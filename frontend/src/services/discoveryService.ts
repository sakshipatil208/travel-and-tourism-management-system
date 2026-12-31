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
}

function classifyPlace(title: string, summary: string): string {
  const s = `${title} ${summary}`.toLowerCase()
  if (/\b(temple|mandir|shrine|mosque|masjid|church|cathedral|monastery|gurudwara|jyotirlinga|pilgrimage|ghat|ashram|dargah|math)\b/.test(s)) return 'RELIGIOUS'
  if (/\b(fort|palace|citadel|castle|haveli|ruins|heritage|monument|mahal|gate|tomb|stepwell|wada)\b/.test(s)) return 'HERITAGE'
  if (/\b(waterfall|falls|lake|dam|river|reservoir|beach|island|lagoon|coast|spring|kund)\b/.test(s)) return 'NATURE'
  if (/\b(cave|leni|caves|rock-cut|archaeolog)\b/.test(s)) return 'CAVES'
  if (/\b(hill|mountain|peak|trek|valley|sanctuary|national park|wildlife|forest|reserve|ghats|pass|point)\b/.test(s)) return 'ADVENTURE'
  if (/\b(museum|gallery|art|vineyard|winery|smarak|memorial|cultural|market|bazaar|garden|park)\b/.test(s)) return 'CULTURAL'
  return 'LANDMARK'
}

function isUsefulTitle(title: string): boolean {
  const tl = title.toLowerCase()
  if (!title.trim()) return false
  return !(
    tl.startsWith('list of') || tl.startsWith('tourism in') || tl.includes('disambiguation') ||
    tl.includes('constituency') || tl.includes('election') || tl.includes('pincode') ||
    tl.includes('municipal corporation') || tl.includes('lok sabha') || tl.includes('vidhan sabha')
  )
}

async function wikiSearch(query: string, limit = 20): Promise<any[]> {
  try {
    const url = `${WIKI_API}?action=query&format=json&origin=*&generator=search&gsrsearch=${encodeURIComponent(query)}&gsrlimit=${limit}&gsrnamespace=0&prop=pageimages|extracts|coordinates&piprop=thumbnail&pithumbsize=800&exintro=1&explaintext=1&exsentences=2&colimit=1`
    const json = await (await fetch(url)).json()
    return (Object.values(json?.query?.pages || {}) as any[]).filter((p) => isUsefulTitle(p.title || ''))
  } catch { return [] }
}

async function wikiGeosearch(lat: number, lon: number, radius = 10000, limit = 50): Promise<any[]> {
  try {
    const url = `${WIKI_API}?action=query&format=json&origin=*&generator=geosearch&ggscoord=${lat}|${lon}&ggsradius=${Math.min(10000, radius)}&ggslimit=${limit}&prop=pageimages|extracts|coordinates&piprop=thumbnail&pithumbsize=800&exintro=1&explaintext=1&exsentences=2&colimit=1`
    const json = await (await fetch(url)).json()
    return (Object.values(json?.query?.pages || {}) as any[]).filter((p) => isUsefulTitle(p.title || ''))
  } catch { return [] }
}

async function wikiBatchTitles(names: string[]): Promise<Record<string, any>> {
  const out: Record<string, any> = {}
  const chunks: string[][] = []
  for (let i = 0; i < names.length; i += 20) chunks.push(names.slice(i, i + 20))
  await Promise.all(
    chunks.map(async (chunk) => {
      try {
        const url = `${WIKI_API}?action=query&format=json&origin=*&redirects=1&titles=${encodeURIComponent(chunk.join('|'))}&prop=pageimages|extracts|coordinates&piprop=thumbnail&pithumbsize=700&exintro=1&explaintext=1&exsentences=2&colimit=1`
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
    if (mk.startsWith(k) || mk.includes(k)) return mv
  }
  return null
}

function getKnownDistricts(iso2: string, regionName: string): string[] {
  const key = `${iso2.toUpperCase()}:${regionName}`
  const rec = districtsMap as Record<string, string[]>
  if (rec[key]) return rec[key]
  const found = Object.entries(rec).find(([k]) => k.toLowerCase() === key.toLowerCase())
  return found ? found[1] : []
}

// Level 2: Load all States / UTs / Provinces WITH real photos
export async function fetchRegionsWithPhotos(countryIso2: string): Promise<{ country: any; regions: RegionItem[]; source: string }> {
  if (!isStaticPages) {
    const { data } = await api.get('/destinations/discover/regions', { params: { countryIso2 } })
    return data
  }
  const country = catalog.countries.find((c) => c.iso2.toLowerCase() === countryIso2.toLowerCase()) || catalog.countries[0]
  const dbRegs = catalog.regions.filter((r) => r.countryIso2 === country.iso2)
  if (dbRegs.length > 0) {
    const infoMap = await wikiBatchTitles(dbRegs.map((r) => r.name))
    return {
      country,
      source: 'HUNTER_AND_WIKIPEDIA_LIVE',
      regions: dbRegs.map((r) => {
        const w = findWiki(infoMap, r.name)
        return {
          ...r,
          districtCount: getKnownDistricts(country.iso2, r.name).length,
          imageUrl: w?.thumbnail?.source || '',
          summary: w?.extract || '',
        }
      }),
    }
  }
  const live = await wikiSearch(`states provinces regions cities tourist destinations ${country.name}`, 24)
  return {
    country,
    source: 'WIKIPEDIA_LIVE',
    regions: live.map((p) => ({
      name: p.title,
      regionType: 'REGION',
      districtCount: 0,
      imageUrl: p.thumbnail?.source || '',
      summary: p.extract || `Explore places in ${p.title}, ${country.name}.`,
    })),
  }
}

// Level 3: Load ALL Districts / Cities of a State WITH real photos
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
          summary: w?.extract || `Explore every temple, fort, waterfall, cave, and attraction in ${name}, ${regionName}.`,
          latitude: w?.coordinates?.[0]?.lat,
          longitude: w?.coordinates?.[0]?.lon,
        }
      }),
    }
  }
  const live = await wikiSearch(`districts cities towns in ${regionName} ${country.name}`, 28)
  return {
    country,
    regionName,
    source: 'WIKIPEDIA_LIVE',
    districts: live.map((p) => ({
      name: p.title,
      regionName,
      countryName: country.name,
      countryIso2: country.iso2,
      imageUrl: p.thumbnail?.source || '',
      summary: p.extract || `Discover all attractions in ${p.title}.`,
      latitude: p.coordinates?.[0]?.lat,
      longitude: p.coordinates?.[0]?.lon,
    })),
  }
}

// Level 4: Load EVERY real tourist place in ANY District / City (multi-query + geosearch!)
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
  const focus = districtName || regionName || country.name
  const ctx = regionName && regionName !== focus ? `${regionName} ${country.name}` : country.name
  const scopeLabel = [districtName, regionName, country.name].filter(Boolean).join(', ')

  const curated = catalog.destinations.filter((d) => {
    if (d.countryIso2 !== country.iso2) return false
    if (districtName) return d.city.toLowerCase().includes(districtName.toLowerCase()) || d.name.toLowerCase().includes(districtName.toLowerCase())
    if (regionId) return d.regionId === regionId
    return true
  })

  // Fire 5 parallel targeted Wikipedia searches + geosearch for maximum real place coverage!
  const queries = [
    `tourist attractions in ${focus} ${ctx}`,
    `${focus} temples forts caves waterfalls`,
    `${focus} lakes dams hills viewpoints parks`,
    `${focus} heritage museums monuments ${ctx}`,
    `places to visit ${focus} ${regionName || ''}`,
  ]

  const searchBatches = await Promise.all(queries.map((q) => wikiSearch(q, 25)))
  let geoPages: any[] = []
  const centerHit = await wikiSearch(`${focus} ${ctx}`, 1)
  const lat = centerHit?.[0]?.coordinates?.[0]?.lat
  const lon = centerHit?.[0]?.coordinates?.[0]?.lon
  if (lat != null && lon != null) {
    geoPages = await wikiGeosearch(lat, lon, 10000, 50)
  }

  const seen = new Set(curated.map((d) => d.name.toLowerCase()))
  const merged: PlaceItem[] = []
  const pushPage = (p: any) => {
    const title = p.title || ''
    const key = title.toLowerCase()
    if (!title || seen.has(key) || key === focus.toLowerCase() || key === `${focus.toLowerCase()} district`) return
    seen.add(key)
    const summary = p.extract || `Notable landmark and travel destination in ${scopeLabel}.`
    merged.push({
      title,
      imageUrl: p.thumbnail?.source || '',
      summary,
      category: classifyPlace(title, summary),
      countryName: country.name,
      countryIso2: country.iso2,
      regionName,
      districtName,
      source: 'Wikipedia',
      wikiUrl: `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}`,
      latitude: p.coordinates?.[0]?.lat,
      longitude: p.coordinates?.[0]?.lon,
    })
  }

  for (const batch of searchBatches) batch.forEach(pushPage)
  geoPages.forEach(pushPage)

  // Places WITH real high-res photographs first!
  merged.sort((a, b) => Number(Boolean(b.imageUrl)) - Number(Boolean(a.imageUrl)))
  const page = merged.slice(offset, offset + limit)

  return {
    country,
    scopeLabel,
    curatedDestinations: curated,
    discoveredPlaces: page,
    totalDiscovered: merged.length,
    hasMore: offset + limit < merged.length,
    nextOffset: offset + page.length,
    source: merged.length ? (curated.length ? 'HUNTER_AND_WIKIPEDIA_LIVE' : 'WIKIPEDIA_LIVE') : 'HUNTER_CATALOG',
    note: `Discovered ${merged.length} real places & landmarks in ${scopeLabel} using multi-query + geosearch.`,
  }
}
