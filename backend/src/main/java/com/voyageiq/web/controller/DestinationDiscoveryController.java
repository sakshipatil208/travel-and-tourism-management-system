package com.voyageiq.web.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.voyageiq.common.ApiException;
import com.voyageiq.domain.entity.Country;
import com.voyageiq.domain.entity.Destination;
import com.voyageiq.domain.entity.Region;
import com.voyageiq.domain.repository.CountryRepository;
import com.voyageiq.domain.repository.DestinationRepository;
import com.voyageiq.domain.repository.RegionRepository;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestClient;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.*;

/**
 * Discovers real travel places with photographs for ANY of the 195 UN countries
 * or ANY state/union territory/province by combining Hunter's curated database
 * with the free, keyless MediaWiki / Wikipedia pageimages API.
 */
@RestController
@RequestMapping("/api/destinations")
public class DestinationDiscoveryController {

    private final CountryRepository countryRepository;
    private final RegionRepository regionRepository;
    private final DestinationRepository destinationRepository;
    private final RestClient restClient;
    private final ObjectMapper objectMapper;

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
    }

    @GetMapping("/discover")
    public Map<String, Object> discover(
        @RequestParam String countryIso2,
        @RequestParam(required = false) Long regionId,
        @RequestParam(required = false) String regionName
    ) {
        Country country = countryRepository.findByIso2IgnoreCase(countryIso2.trim())
            .orElseThrow(() -> ApiException.notFound("Country not found: " + countryIso2));

        Region region = null;
        if (regionId != null) {
            region = regionRepository.findById(regionId).orElse(null);
        }
        String resolvedRegionName = (region != null)
            ? region.getName()
            : (regionName != null && !regionName.isBlank() ? regionName.trim() : null);

        // 1. Hunter curated database destinations matching this country / region
        List<Destination> curated = destinationRepository.search(
            null, null, country.getIso2(), region != null ? region.getId() : null,
            null, null, null, false, false
        );
        List<Map<String, Object>> curatedDtos = curated.stream()
            .map(d -> GeoAndDestinationController.toDestDto(d, false))
            .toList();

        // 2. Discover real places with photos from Wikipedia API (keyless, real photos)
        List<Map<String, Object>> discovered = new ArrayList<>();
        String discoverySource = "HUNTER_CATALOG";
        String discoveryNote = null;

        Set<String> seenTitles = new HashSet<>();
        for (Destination d : curated) {
            seenTitles.add(d.getName().toLowerCase(Locale.ROOT));
            seenTitles.add(d.getCity().toLowerCase(Locale.ROOT));
        }

        String scopeLabel = (resolvedRegionName != null)
            ? resolvedRegionName + ", " + country.getName()
            : country.getName();

        try {
            String query = (resolvedRegionName != null)
                ? "tourist attractions in " + resolvedRegionName + " " + country.getName()
                : "tourist attractions in " + country.getName();
            String encoded = URLEncoder.encode(query, StandardCharsets.UTF_8);
            String url = "https://en.wikipedia.org/w/api.php?action=query&format=json"
                + "&generator=search&gsrsearch=" + encoded
                + "&gsrlimit=14&gsrnamespace=0"
                + "&prop=pageimages|extracts|coordinates"
                + "&piprop=thumbnail&pithumbsize=900"
                + "&exintro=1&explaintext=1&exsentences=2"
                + "&colimit=1";

            String raw = restClient.get()
                .uri(url)
                .header("User-Agent", "HunterSmartTravel/1.0 (educational-tourism-platform)")
                .retrieve()
                .body(String.class);

            JsonNode pages = objectMapper.readTree(raw).path("query").path("pages");
            if (!pages.isMissingNode() && pages.isObject()) {
                Iterator<JsonNode> it = pages.elements();
                while (it.hasNext() && discovered.size() < 9) {
                    JsonNode p = it.next();
                    String title = p.path("title").asText("");
                    String thumb = p.path("thumbnail").path("source").asText("");
                    String extract = p.path("extract").asText("");

                    if (title.isBlank() || thumb.isBlank()) continue;
                    String tl = title.toLowerCase(Locale.ROOT);
                    if (tl.startsWith("list of") || tl.startsWith("tourism in") || tl.contains("disambiguation")) continue;
                    if (seenTitles.contains(tl)) continue;
                    seenTitles.add(tl);

                    Map<String, Object> place = new LinkedHashMap<>();
                    place.put("title", title);
                    place.put("imageUrl", thumb);
                    place.put("summary", extract.isBlank() ? "Notable landmark and travel destination in " + scopeLabel + "." : extract);
                    place.put("countryName", country.getName());
                    place.put("countryIso2", country.getIso2());
                    place.put("regionName", resolvedRegionName);
                    place.put("source", "Wikipedia");
                    place.put("wikiUrl", "https://en.wikipedia.org/wiki/" + URLEncoder.encode(title.replace(' ', '_'), StandardCharsets.UTF_8));
                    JsonNode coords = p.path("coordinates");
                    if (coords.isArray() && !coords.isEmpty()) {
                        place.put("latitude", coords.get(0).path("lat").asDouble());
                        place.put("longitude", coords.get(0).path("lon").asDouble());
                    }
                    discovered.add(place);
                }
            }
            if (!discovered.isEmpty()) {
                discoverySource = curatedDtos.isEmpty() ? "WIKIPEDIA_LIVE" : "HUNTER_AND_WIKIPEDIA_LIVE";
                discoveryNote = "Showing verified places with real photography from Wikipedia for " + scopeLabel + ".";
            }
        } catch (Exception ex) {
            discoveryNote = curatedDtos.isEmpty()
                ? "Live place-discovery API is currently unreachable offline. Showing Hunter local catalog only."
                : "Live Wikipedia enrichment unreachable offline; showing curated Hunter destinations.";
        }

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("country", country);
        out.put("region", region);
        out.put("scopeLabel", scopeLabel);
        out.put("curatedDestinations", curatedDtos);
        out.put("discoveredPlaces", discovered);
        out.put("totalCount", curatedDtos.size() + discovered.size());
        out.put("source", discoverySource);
        out.put("note", discoveryNote);
        return out;
    }
}
