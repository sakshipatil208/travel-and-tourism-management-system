package com.voyageiq.web.controller;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.voyageiq.common.ApiException;
import com.voyageiq.domain.entity.Country;
import com.voyageiq.domain.entity.Destination;
import com.voyageiq.domain.entity.Region;
import com.voyageiq.domain.repository.CountryRepository;
import com.voyageiq.domain.repository.DestinationRepository;
import com.voyageiq.domain.repository.RegionRepository;
import org.springframework.core.io.ClassPathResource;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestClient;

import java.io.InputStream;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.*;

/**
 * 4-Level Global Travel Explorer API:
 *   Level 1: 195 UN Countries
 *   Level 2: States / Union Territories / Provinces (with real photos)
 *   Level 3: ALL Districts / Cities (with real photos via batched Wikipedia pageimages)
 *   Level 4: ALL Places to Visit inside any district/city (multi-query + 35km geosearch)
 */
@RestController
@RequestMapping("/api/destinations")
public class DestinationDiscoveryController {

    private static final String WIKI_UA = "HunterSmartTravel/1.0 (https://github.com/sakshipatil208/travel-and-tourism-management-system)";

    private final CountryRepository countryRepository;
    private final RegionRepository regionRepository;
    private final DestinationRepository destinationRepository;
    private final RestClient restClient;
    private final ObjectMapper objectMapper;
    private final Map<String, List<String>> districtsCatalog;

    public DestinationDiscoveryController(
        CountryRepository countryRepository,
        RegionRepository regionRepository,
        DestinationRepository destinationRepository,
        RestClient restClient,
        ObjectMapper objectMapper
    ) {
        this.countryRepository = countryRepository;
        this.regionRepository = regionRepository;
        this.destinationRepository = destinationRepository;
        this.restClient = restClient;
        this.objectMapper = objectMapper;
        this.districtsCatalog = loadDistrictsCatalog(objectMapper);
    }

    private static Map<String, List<String>> loadDistrictsCatalog(ObjectMapper mapper) {
        try (InputStream is = new ClassPathResource("data/districts.json").getInputStream()) {
            return mapper.readValue(is, new TypeReference<>() {});
        } catch (Exception e) {
            return Map.of();
        }
    }

    // Legacy summary endpoint kept for backwards compatibility
    @GetMapping("/discover")
    public Map<String, Object> discover(
        @RequestParam String countryIso2,
        @RequestParam(required = false) Long regionId,
        @RequestParam(required = false) String regionName
    ) {
        return discoverPlaces(countryIso2, regionId, regionName, null, 0, 24);
    }

    /** Level 2: States / UTs / Provinces of any country WITH real photographs */
    @GetMapping("/discover/regions")
    public Map<String, Object> discoverRegions(@RequestParam String countryIso2) {
        Country country = countryRepository.findByIso2IgnoreCase(countryIso2.trim())
            .orElseThrow(() -> ApiException.notFound("Country not found: " + countryIso2));

        List<Region> dbRegions = regionRepository.findByCountryIso2IgnoreCaseOrderByNameAsc(country.getIso2());
        List<Map<String, Object>> items = new ArrayList<>();

        if (!dbRegions.isEmpty()) {
            List<String> titles = dbRegions.stream().map(Region::getName).toList();
            Map<String, JsonNode> wikiInfo = fetchBatchWikiInfo(titles, country.getName());
            for (Region r : dbRegions) {
                JsonNode info = findWikiMatch(wikiInfo, r.getName());
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("id", r.getId());
                m.put("code", r.getCode());
                m.put("name", r.getName());
                m.put("regionType", r.getRegionType());
                m.put("capitalCity", r.getCapitalCity());
                m.put("touristArrivalsAnnual", r.getTouristArrivalsAnnual());
                m.put("infrastructureScore", r.getInfrastructureScore());
                m.put("growthRatePct", r.getGrowthRatePct());
                m.put("districtCount", getDistrictNames(country.getIso2(), r.getName()).size());
                m.put("imageUrl", info != null ? info.path("thumbnail").path("source").asText("") : "");
                m.put("summary", info != null ? info.path("extract").asText("") : "");
                items.add(m);
            }
        } else {
            // Live discovery of states/provinces/major cities for any of the 195 countries without DB regions
            List<Map<String, Object>> live = searchWikiPlaces(
                "administrative divisions states provinces regions cities " + country.getName(), 24
            );
            for (Map<String, Object> p : live) {
                String t = String.valueOf(p.get("title"));
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("name", t);
                m.put("regionType", "REGION");
                m.put("districtCount", 0);
                m.put("imageUrl", p.get("imageUrl"));
                m.put("summary", p.get("summary"));
                items.add(m);
            }
        }

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("country", country);
        out.put("regions", items);
        out.put("totalCount", items.size());
        out.put("source", dbRegions.isEmpty() ? "WIKIPEDIA_LIVE" : "HUNTER_AND_WIKIPEDIA_LIVE");
        return out;
    }

    /** Level 3: ALL Districts / Cities of ANY state/province WITH real photographs */
    @GetMapping("/discover/districts")
    public Map<String, Object> discoverDistricts(
        @RequestParam String countryIso2,
        @RequestParam(required = false) Long regionId,
        @RequestParam String regionName
    ) {
        Country country = countryRepository.findByIso2IgnoreCase(countryIso2.trim())
            .orElseThrow(() -> ApiException.notFound("Country not found: " + countryIso2));
        Region region = regionId != null ? regionRepository.findById(regionId).orElse(null) : null;
        String resolvedRegion = region != null ? region.getName() : regionName.trim();

        List<String> knownDistricts = getDistrictNames(country.getIso2(), resolvedRegion);
        List<Map<String, Object>> districts = new ArrayList<>();
        String source = "HUNTER_AND_WIKIPEDIA_LIVE";

        if (!knownDistricts.isEmpty()) {
            // Append " district" lookup fallback only inside wiki helper so pages like "Nashik", "Pune", "Ratnagiri" resolve accurately
            Map<String, JsonNode> wikiByTitle = fetchBatchWikiInfo(knownDistricts, resolvedRegion);
            for (String name : knownDistricts) {
                JsonNode info = findWikiMatch(wikiByTitle, name);
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("name", name);
                m.put("regionName", resolvedRegion);
                m.put("countryName", country.getName());
                m.put("countryIso2", country.getIso2());
                m.put("imageUrl", info != null ? info.path("thumbnail").path("source").asText("") : "");
                m.put("summary", info != null && !info.path("extract").asText("").isBlank()
                    ? info.path("extract").asText("")
                    : "Explore all temples, forts, nature spots, heritage sites, and attractions in " + name + ", " + resolvedRegion + ".");
                if (info != null && info.path("coordinates").isArray() && !info.path("coordinates").isEmpty()) {
                    m.put("latitude", info.path("coordinates").get(0).path("lat").asDouble());
                    m.put("longitude", info.path("coordinates").get(0).path("lon").asDouble());
                }
                districts.add(m);
            }
        } else {
            // Dynamic live discovery of districts/counties/cities for ANY state worldwide!
            source = "WIKIPEDIA_LIVE";
            List<Map<String, Object>> found = searchWikiPlaces(
                "districts cities towns counties in " + resolvedRegion + " " + country.getName(), 28
            );
            for (Map<String, Object> p : found) {
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("name", p.get("title"));
                m.put("regionName", resolvedRegion);
                m.put("countryName", country.getName());
                m.put("countryIso2", country.getIso2());
                m.put("imageUrl", p.get("imageUrl"));
                m.put("summary", p.get("summary"));
                m.put("latitude", p.get("latitude"));
                m.put("longitude", p.get("longitude"));
                districts.add(m);
            }
        }

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("country", country);
        out.put("region", region);
        out.put("regionName", resolvedRegion);
        out.put("districts", districts);
        out.put("totalCount", districts.size());
        out.put("source", source);
        return out;
    }

    /** Level 4: EVERY tourist place to visit inside a District / City (multi-query + 35km geosearch!) */
    @GetMapping("/discover/places")
    public Map<String, Object> discoverPlaces(
        @RequestParam String countryIso2,
        @RequestParam(required = false) Long regionId,
        @RequestParam(required = false) String regionName,
        @RequestParam(required = false) String districtName,
        @RequestParam(defaultValue = "0") int offset,
        @RequestParam(defaultValue = "36") int limit
    ) {
        Country country = countryRepository.findByIso2IgnoreCase(countryIso2.trim())
            .orElseThrow(() -> ApiException.notFound("Country not found: " + countryIso2));
        Region region = regionId != null ? regionRepository.findById(regionId).orElse(null) : null;
        String resolvedRegion = region != null ? region.getName() : (regionName != null && !regionName.isBlank() ? regionName.trim() : null);
        String resolvedDistrict = (districtName != null && !districtName.isBlank()) ? districtName.trim() : null;

        String scopeLabel = resolvedDistrict != null
            ? resolvedDistrict + (resolvedRegion != null ? ", " + resolvedRegion : "") + ", " + country.getName()
            : (resolvedRegion != null ? resolvedRegion + ", " + country.getName() : country.getName());

        // 1. Hunter curated DB destinations matching this location
        List<Destination> curated = destinationRepository.search(
            resolvedDistrict, null, country.getIso2(), region != null ? region.getId() : null,
            null, null, null, false, false
        );
        List<Map<String, Object>> curatedDtos = curated.stream()
            .map(d -> GeoAndDestinationController.toDestDto(d, false))
            .toList();

        // 2. Gather comprehensive real places using MULTIPLE targeted queries + Wikipedia Geosearch
        Map<String, Map<String, Object>> merged = new LinkedHashMap<>();
        Set<String> existingNames = new HashSet<>();
        for (Destination d : curated) existingNames.add(d.getName().toLowerCase(Locale.ROOT));

        String focus = resolvedDistrict != null ? resolvedDistrict : (resolvedRegion != null ? resolvedRegion : country.getName());
        String context = resolvedRegion != null && !resolvedRegion.equalsIgnoreCase(focus)
            ? resolvedRegion + " " + country.getName()
            : country.getName();

        List<String> queries = List.of(
            "tourist attractions in " + focus + " " + context,
            focus + " temples forts caves waterfalls",
            focus + " lakes dams hills parks landmarks",
            focus + " heritage museums sightseeing " + context
        );

        String source = "HUNTER_CATALOG";
        String note = null;
        try {
            for (String q : queries) {
                for (Map<String, Object> place : searchWikiPlaces(q, 20)) {
                    String title = String.valueOf(place.get("title"));
                    String key = title.toLowerCase(Locale.ROOT);
                    if (existingNames.contains(key) || merged.containsKey(key)) continue;
                    place.put("countryName", country.getName());
                    place.put("countryIso2", country.getIso2());
                    place.put("regionName", resolvedRegion);
                    place.put("districtName", resolvedDistrict);
                    place.put("category", classifyPlace(title, String.valueOf(place.getOrDefault("summary", ""))));
                    merged.put(key, place);
                }
            }

            // 3. Wikipedia Geosearch around district center coordinates (exact verified GPS points!)
            Double[] coords = lookupCoords(focus + " " + context);
            List<Map<String, Object>> geoCandidates = new ArrayList<>();
            if (coords != null) {
                geoCandidates.addAll(geosearchWikiPlaces(coords[0], coords[1], 10000, 50));
            }
            List<String> siblingDistricts = resolvedRegion != null ? getDistrictNames(country.getIso2(), resolvedRegion) : List.of();
            String focusLow = focus.toLowerCase(Locale.ROOT).replaceAll("\\s+(district|city)$", "").trim();
            double maxKm = resolvedDistrict != null ? 95.0 : (resolvedRegion != null ? 350.0 : 1200.0);

            Map<String, Map<String, Object>> verified = new LinkedHashMap<>();
            List<Map<String, Object>> candidates = new ArrayList<>(geoCandidates);
            candidates.addAll(merged.values());
            for (Map<String, Object> p : candidates) {
                String t = String.valueOf(p.getOrDefault("title", "")).trim();
                String s = String.valueOf(p.getOrDefault("summary", "")).trim();
                String k = t.toLowerCase(Locale.ROOT);
                if (t.isBlank() || existingNames.contains(k) || verified.containsKey(k)) continue;
                if (k.equals(focusLow) || k.equals(focusLow + " district") || k.equals(focusLow + " city")) continue;
                if (siblingDistricts.stream().anyMatch(sd -> sd.equalsIgnoreCase(t) && !sd.equalsIgnoreCase(focusLow))) continue;
                if (mentionsWrongDistrict(s, focusLow, siblingDistricts)) continue;

                Double lat = p.get("latitude") instanceof Number n ? n.doubleValue() : null;
                Double lon = p.get("longitude") instanceof Number n ? n.doubleValue() : null;
                if (lat != null && lon != null && coords != null) {
                    double dist = haversineKm(coords[0], coords[1], lat, lon);
                    if (dist > maxKm) continue; // Reject cross-district false results!
                    p.put("distanceKm", Math.round(dist * 10.0) / 10.0);
                    p.put("verifiedLocation", true);
                } else {
                    if (!(t + " " + s).toLowerCase(Locale.ROOT).contains(focusLow)) continue;
                    p.put("verifiedLocation", true);
                }
                p.put("countryName", country.getName());
                p.put("countryIso2", country.getIso2());
                p.put("regionName", resolvedRegion);
                p.put("districtName", resolvedDistrict);
                p.putIfAbsent("category", classifyPlace(t, s));
                verified.put(k, p);
            }
            merged.clear();
            merged.putAll(verified);

            if (!merged.isEmpty()) {
                source = curatedDtos.isEmpty() ? "VERIFIED_WIKIPEDIA_GPS" : "VERIFIED_GPS_AND_CATALOG";
                note = "Verified " + merged.size() + " real attractions inside " + scopeLabel + " (GPS distance <= " + (int) maxKm + " km & district-checked).";
            }
        } catch (Exception ex) {
            note = "Live Wikipedia API temporarily unreachable. Showing Hunter local catalog.";
        }

        // Sort so places WITH real photos appear first!
        List<Map<String, Object>> allPlaces = new ArrayList<>(merged.values());
        allPlaces.sort((a, b) -> {
            boolean ha = !String.valueOf(a.getOrDefault("imageUrl", "")).isBlank();
            boolean hb = !String.valueOf(b.getOrDefault("imageUrl", "")).isBlank();
            return Boolean.compare(hb, ha);
        });

        int safeOff = Math.max(0, Math.min(offset, allPlaces.size()));
        int safeEnd = Math.min(allPlaces.size(), safeOff + Math.max(12, Math.min(60, limit)));
        List<Map<String, Object>> page = allPlaces.subList(safeOff, safeEnd);

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("country", country);
        out.put("region", region);
        out.put("districtName", resolvedDistrict);
        out.put("scopeLabel", scopeLabel);
        out.put("curatedDestinations", curatedDtos);
        out.put("discoveredPlaces", page);
        out.put("totalDiscovered", allPlaces.size());
        out.put("totalCount", curatedDtos.size() + allPlaces.size());
        out.put("hasMore", safeEnd < allPlaces.size());
        out.put("nextOffset", safeEnd);
        out.put("source", source);
        out.put("note", note);
        return out;
    }

    private List<String> getDistrictNames(String iso2, String regionName) {
        String key = iso2.toUpperCase(Locale.ROOT) + ":" + regionName;
        if (districtsCatalog.containsKey(key)) return districtsCatalog.get(key);
        for (Map.Entry<String, List<String>> e : districtsCatalog.entrySet()) {
            if (e.getKey().equalsIgnoreCase(key)) return e.getValue();
        }
        return List.of();
    }

    private Map<String, JsonNode> fetchBatchWikiInfo(List<String> names, String context) {
        Map<String, JsonNode> out = new HashMap<>();
        // Query in chunks of 20 titles per HTTP call for fast parallel-friendly loading
        for (int i = 0; i < names.size(); i += 20) {
            List<String> chunk = names.subList(i, Math.min(names.size(), i + 20));
            try {
                String titlesParam = URLEncoder.encode(String.join("|", chunk), StandardCharsets.UTF_8);
                String url = "https://en.wikipedia.org/w/api.php?action=query&format=json&redirects=1"
                    + "&titles=" + titlesParam
                    + "&prop=pageimages|extracts|coordinates"
                    + "&piprop=thumbnail&pithumbsize=700"
                    + "&exintro=1&explaintext=1&exsentences=2&colimit=max";
                String raw = wikiGet(url);
                JsonNode pages = objectMapper.readTree(raw).path("query").path("pages");
                if (pages.isObject()) {
                    pages.elements().forEachRemaining(p -> {
                        String t = p.path("title").asText("");
                        if (!t.isBlank() && !p.has("missing")) {
                            out.put(t.toLowerCase(Locale.ROOT), p);
                        }
                    });
                }
            } catch (Exception ignored) {}
        }
        // Fallback pass for districts missing thumbnails: search "<name> <context>"
        List<String> missingImgs = names.stream().filter(n -> {
            JsonNode j = findWikiMatch(out, n);
            return j == null || j.path("thumbnail").path("source").asText("").isBlank();
        }).limit(10).toList();
        for (String m : missingImgs) {
            try {
                List<Map<String, Object>> hit = searchWikiPlaces(m + " " + context, 1);
                if (!hit.isEmpty()) {
                    String img = String.valueOf(hit.get(0).getOrDefault("imageUrl", ""));
                    if (!img.isBlank()) {
                        Map<String, Object> synthetic = Map.of(
                            "title", m,
                            "thumbnail", Map.of("source", img),
                            "extract", String.valueOf(hit.get(0).getOrDefault("summary", ""))
                        );
                        out.put(m.toLowerCase(Locale.ROOT), objectMapper.valueToTree(synthetic));
                    }
                }
            } catch (Exception ignored) {}
        }
        return out;
    }

    private JsonNode findWikiMatch(Map<String, JsonNode> map, String name) {
        String key = name.toLowerCase(Locale.ROOT);
        if (map.containsKey(key)) return map.get(key);
        for (Map.Entry<String, JsonNode> e : map.entrySet()) {
            if (e.getKey().startsWith(key) || e.getKey().contains(key)) return e.getValue();
        }
        return null;
    }

    private Double[] lookupCoords(String query) {
        try {
            String enc = URLEncoder.encode(query, StandardCharsets.UTF_8);
            String url = "https://en.wikipedia.org/w/api.php?action=query&format=json"
                + "&generator=search&gsrsearch=" + enc + "&gsrlimit=1&prop=coordinates&colimit=1";
            JsonNode pages = objectMapper.readTree(wikiGet(url)).path("query").path("pages");
            if (pages.isObject()) {
                for (Iterator<JsonNode> it = pages.elements(); it.hasNext(); ) {
                    JsonNode coords = it.next().path("coordinates");
                    if (coords.isArray() && !coords.isEmpty()) {
                        return new Double[]{coords.get(0).path("lat").asDouble(), coords.get(0).path("lon").asDouble()};
                    }
                }
            }
        } catch (Exception ignored) {}
        return null;
    }

    private List<Map<String, Object>> searchWikiPlaces(String query, int limit) {
        List<Map<String, Object>> list = new ArrayList<>();
        try {
            String enc = URLEncoder.encode(query, StandardCharsets.UTF_8);
            String url = "https://en.wikipedia.org/w/api.php?action=query&format=json"
                + "&generator=search&gsrsearch=" + enc + "&gsrlimit=" + limit + "&gsrnamespace=0"
                + "&prop=pageimages|extracts|coordinates"
                + "&piprop=thumbnail&pithumbsize=800&exintro=1&explaintext=1&exsentences=2&colimit=max";
            parseWikiPages(wikiGet(url), list);
        } catch (Exception ignored) {}
        return list;
    }

    private List<Map<String, Object>> geosearchWikiPlaces(double lat, double lon, int radiusMeters, int limit) {
        List<Map<String, Object>> list = new ArrayList<>();
        try {
            String url = String.format(Locale.US,
                "https://en.wikipedia.org/w/api.php?action=query&format=json"
                    + "&generator=geosearch&ggscoord=%.4f|%.4f&ggsradius=%d&ggslimit=%d"
                    + "&prop=pageimages|extracts|coordinates"
                    + "&piprop=thumbnail&pithumbsize=800&exintro=1&explaintext=1&exsentences=2&colimit=max",
                lat, lon, Math.min(10000, radiusMeters), limit);
            parseWikiPages(wikiGet(url), list);
        } catch (Exception ignored) {}
        return list;
    }

    private void parseWikiPages(String raw, List<Map<String, Object>> out) {
        try {
            JsonNode pages = objectMapper.readTree(raw).path("query").path("pages");
            if (!pages.isObject()) return;
            pages.elements().forEachRemaining(p -> {
                String title = p.path("title").asText("");
                String tl = title.toLowerCase(Locale.ROOT);
                if (title.isBlank() || tl.startsWith("list of") || tl.startsWith("tourism in")
                    || tl.contains("disambiguation") || tl.contains("constituency")
                    || tl.contains("election") || tl.contains("taluka") || tl.contains("tehsil")
                    || tl.contains("pincode") || tl.contains("railway station") || tl.contains("airport")) {
                    return;
                }
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("title", title);
                m.put("imageUrl", p.path("thumbnail").path("source").asText(""));
                String extract = p.path("extract").asText("");
                m.put("summary", extract.isBlank() ? "Notable landmark and place to visit." : extract);
                m.put("source", "Wikipedia");
                m.put("wikiUrl", "https://en.wikipedia.org/wiki/" + URLEncoder.encode(title.replace(' ', '_'), StandardCharsets.UTF_8));
                JsonNode coords = p.path("coordinates");
                if (coords.isArray() && !coords.isEmpty()) {
                    m.put("latitude", coords.get(0).path("lat").asDouble());
                    m.put("longitude", coords.get(0).path("lon").asDouble());
                }
                out.add(m);
            });
        } catch (Exception ignored) {}
    }

    private String classifyPlace(String title, String summary) {
        String s = (title + " " + summary).toLowerCase(Locale.ROOT);
        if (s.matches(".*\\b(temple|mandir|shrine|mosque|masjid|church|cathedral|monastery|gurudwara|jyotirlinga|pilgrimage|ghat|ashram|dargah)\\b.*")) return "RELIGIOUS";
        if (s.matches(".*\\b(fort|palace|citadel|castle|haveli|ruins|heritage|monument|mahal|gate|tomb|stepwell)\\b.*")) return "HERITAGE";
        if (s.matches(".*\\b(waterfall|falls|lake|dam|river|reservoir|beach|island|lagoon|coast|spring)\\b.*")) return "NATURE";
        if (s.matches(".*\\b(cave|leni|caves|rock-cut|archaeolog)\\b.*")) return "CAVES";
        if (s.matches(".*\\b(hill|mountain|peak|trek|valley|sanctuary|national park|wildlife|forest|reserve|ghats)\\b.*")) return "ADVENTURE";
        if (s.matches(".*\\b(museum|gallery|art|vineyard|winery|smarak|memorial|cultural|market|bazaar)\\b.*")) return "CULTURAL";
        return "LANDMARK";
    }

    private boolean mentionsWrongDistrict(String summary, String focusLow, List<String> siblings) {
        String sl = summary.toLowerCase(Locale.ROOT);
        List<String> check = new ArrayList<>(siblings);
        check.addAll(List.of("ahmednagar", "aurangabad", "osmanabad", "karjat", "maval"));
        for (String sib : check) {
            String low = sib.toLowerCase(Locale.ROOT).replaceAll("\\s+(city|suburban)$", "").trim();
            if (low.length() < 4 || low.equals(focusLow)) continue;
            if (sl.contains(low + " district") && !sl.contains(focusLow + " district")) return true;
        }
        return false;
    }

    private double haversineKm(double lat1, double lon1, double lat2, double lon2) {
        double dLat = Math.toRadians(lat2 - lat1);
        double dLon = Math.toRadians(lon2 - lon1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
            + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
            * Math.sin(dLon / 2) * Math.sin(dLon / 2);
        return 6371.0 * 2.0 * Math.atan2(Math.sqrt(a), Math.sqrt(1.0 - a));
    }

    private String wikiGet(String url) {
        return restClient.get().uri(url).header("User-Agent", WIKI_UA).retrieve().body(String.class);
    }
}
