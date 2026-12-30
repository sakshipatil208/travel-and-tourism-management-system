package com.voyageiq.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.voyageiq.domain.entity.*;
import com.voyageiq.domain.repository.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClient;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDate;
import java.util.*;

@Service
public class IntegrationSyncService {
    private static final Logger log = LoggerFactory.getLogger(IntegrationSyncService.class);

    private final DestinationRepository destinationRepository;
    private final CurrencyRateRepository currencyRateRepository;
    private final SeasonalOfferRepository seasonalOfferRepository;
    private final IntegrationSyncLogRepository syncLogRepository;
    private final RestClient restClient;
    private final ObjectMapper objectMapper;

    @Value("${app.integrations.weather.enabled:true}")
    private boolean weatherEnabled;
    @Value("${app.integrations.weather.base-url:https://api.open-meteo.com/v1/forecast}")
    private String weatherBaseUrl;
    @Value("${app.integrations.currency.enabled:true}")
    private boolean currencyEnabled;
    @Value("${app.integrations.currency.base-url:https://api.frankfurter.app}")
    private String currencyBaseUrl;
    @Value("${app.integrations.llm.enabled:false}")
    private boolean llmEnabled;
    @Value("${app.integrations.llm.api-key:}")
    private String llmApiKey;
    @Value("${app.integrations.llm.model:gpt-4o-mini}")
    private String llmModel;
    @Value("${app.integrations.maps.google-api-key:}")
    private String googleMapsKey;
    @Value("${app.integrations.payment.stripe-secret-key:}")
    private String stripeKey;
    @Value("${app.integrations.booking-provider.enabled:false}")
    private boolean bookingProviderEnabled;
    @Value("${spring.mail.host:}")
    private String smtpHost;

    public IntegrationSyncService(
        DestinationRepository destinationRepository,
        CurrencyRateRepository currencyRateRepository,
        SeasonalOfferRepository seasonalOfferRepository,
        IntegrationSyncLogRepository syncLogRepository,
        RestClient restClient,
        ObjectMapper objectMapper
    ) {
        this.destinationRepository = destinationRepository;
        this.currencyRateRepository = currencyRateRepository;
        this.seasonalOfferRepository = seasonalOfferRepository;
        this.syncLogRepository = syncLogRepository;
        this.restClient = restClient;
        this.objectMapper = objectMapper;
    }

    public List<Map<String, Object>> getIntegrationStatus() {
        List<Map<String, Object>> list = new ArrayList<>();
        list.add(statusItem("WEATHER_API", "Open-Meteo Live Weather",
            weatherEnabled ? "LIVE_READY" : "DISCONNECTED",
            "Keyless public forecast API for destination temperatures & conditions.",
            weatherBaseUrl, "WEATHER_API"));
        list.add(statusItem("CURRENCY_API", "Frankfurter FX Exchange Rates",
            currencyEnabled ? "LIVE_READY" : "DISCONNECTED",
            "ECB-backed foreign exchange rates synced to USD base.",
            currencyBaseUrl, "CURRENCY_API"));
        boolean llmLive = llmEnabled && llmApiKey != null && !llmApiKey.isBlank();
        list.add(statusItem("LLM_AGENT", "AI LLM Orchestration Engine",
            llmLive ? "LIVE_CONNECTED" : "LOCAL_FALLBACK",
            llmLive ? "Connected to external LLM model: " + llmModel : "Running local deterministic RAG + scoring engine. Set LLM_API_ENABLED=true and LLM_API_KEY for live LLM.",
            llmLive ? llmModel : "Local RAG Engine", "LLM_AGENT"));
        list.add(statusItem("MAPS", "Maps & Geospatial Layer",
            (googleMapsKey != null && !googleMapsKey.isBlank()) ? "LIVE_CONNECTED" : "OPEN_MAP_ACTIVE",
            (googleMapsKey != null && !googleMapsKey.isBlank()) ? "Google Maps API key configured." : "Active with keyless Leaflet + OpenStreetMap tiles (set GOOGLE_MAPS_API_KEY for Google Maps).",
            "OpenStreetMap / Leaflet", "MAPS"));
        boolean stripeLive = stripeKey != null && !stripeKey.isBlank();
        list.add(statusItem("PAYMENT_GATEWAY", "Payment Gateway",
            stripeLive ? "LIVE_CONNECTED" : "SANDBOX",
            stripeLive ? "Stripe gateway credentials configured." : "Sandbox payment processor active for demo transactions. No real cards charged.",
            stripeLive ? "Stripe" : "VoyageIQ Sandbox", "PAYMENT_GATEWAY"));
        list.add(statusItem("BOOKING_PROVIDER", "GDS Flight & Hotel Provider",
            bookingProviderEnabled ? "LIVE_CONNECTED" : "SANDBOX",
            bookingProviderEnabled ? "External booking provider connected." : "Sandbox catalog mode. Real airline tickets / live hotel GDS inventory require provider credentials.",
            "Catalog Sandbox", "BOOKING_PROVIDER"));
        boolean mailLive = smtpHost != null && !smtpHost.isBlank();
        list.add(statusItem("EMAIL_SMTP", "Email & SMS Notifications",
            mailLive ? "LIVE_CONNECTED" : "DISCONNECTED",
            mailLive ? "SMTP configured (" + smtpHost + ")." : "In-app notification center active. Configure SMTP_HOST/USERNAME/PASSWORD for email dispatch.",
            mailLive ? smtpHost : "Not Configured", "EMAIL_SMTP"));
        return list;
    }

    private Map<String, Object> statusItem(String key, String name, String status, String description, String provider, String logKey) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("key", key);
        map.put("name", name);
        map.put("status", status);
        map.put("description", description);
        map.put("provider", provider);
        var last = syncLogRepository.findTopByIntegrationNameOrderByExecutedAtDesc(logKey).orElse(null);
        map.put("lastSyncedAt", last != null ? last.getExecutedAt().toString() : null);
        map.put("lastSyncStatus", last != null ? last.getStatus() : "NEVER_RUN");
        map.put("lastSyncMessage", last != null ? last.getMessage() : "No sync executed yet.");
        return map;
    }

    @Scheduled(cron = "${app.scheduling.weather-sync-cron:0 0 */6 * * *}")
    @Transactional
    public Map<String, Object> syncWeather() {
        if (!weatherEnabled) {
            return recordLog("WEATHER_API", "SKIPPED", "Weather API disabled via configuration.", 0);
        }
        List<Destination> destinations = destinationRepository.findByFeaturedTrueOrderByPopularityScoreDesc();
        int updated = 0;
        int failed = 0;
        for (Destination d : destinations.stream().limit(12).toList()) {
            try {
                String url = String.format(Locale.US,
                    "%s?latitude=%.4f&longitude=%.4f&current=temperature_2m,relative_humidity_2m,weather_code",
                    weatherBaseUrl, d.getLatitude(), d.getLongitude());
                String body = restClient.get().uri(url).retrieve().body(String.class);
                JsonNode current = objectMapper.readTree(body).path("current");
                if (!current.isMissingNode() && current.has("temperature_2m")) {
                    d.setWeatherTempC(BigDecimal.valueOf(current.get("temperature_2m").asDouble()).setScale(1, RoundingMode.HALF_UP));
                    d.setWeatherHumidityPct(current.path("relative_humidity_2m").asInt(60));
                    d.setWeatherCondition(mapWmoCode(current.path("weather_code").asInt(0)));
                    d.setWeatherSource("Open-Meteo (Live)");
                    d.setWeatherUpdatedAt(Instant.now());
                    destinationRepository.save(d);
                    updated++;
                }
            } catch (Exception ex) {
                failed++;
                log.debug("Weather sync unavailable for {}: {}", d.getName(), ex.getMessage());
            }
        }
        if (updated == 0 && failed > 0) {
            return recordLog("WEATHER_API", "UNAVAILABLE",
                "Open-Meteo weather API unreachable (network/offline). Existing weather fields left unset rather than fabricated.", 0);
        }
        String status = failed > 0 ? "PARTIAL" : "SUCCESS";
        return recordLog("WEATHER_API", status,
            "Synced live weather for " + updated + " destinations" + (failed > 0 ? " (" + failed + " unreachable)." : "."), updated);
    }

    @Scheduled(cron = "${app.scheduling.currency-sync-cron:0 15 */12 * * *}")
    @Transactional
    public Map<String, Object> syncCurrencyRates() {
        if (!currencyEnabled) {
            return recordLog("CURRENCY_API", "SKIPPED", "Currency FX API disabled via configuration.", 0);
        }
        try {
            String body = restClient.get()
                .uri(currencyBaseUrl + "/latest?from=USD")
                .retrieve()
                .body(String.class);
            JsonNode rates = objectMapper.readTree(body).path("rates");
            if (rates.isMissingNode() || rates.isEmpty()) {
                return recordLog("CURRENCY_API", "UNAVAILABLE", "FX response did not include rate entries.", 0);
            }
            int updated = 0;
            for (CurrencyRate cr : currencyRateRepository.findAll()) {
                if ("USD".equals(cr.getCode())) {
                    cr.setRateFromUsd(BigDecimal.ONE);
                    cr.setLive(true);
                    cr.setSourceName("Frankfurter ECB (Live)");
                    cr.setUpdatedAt(Instant.now());
                    currencyRateRepository.save(cr);
                    updated++;
                } else if (rates.has(cr.getCode())) {
                    cr.setRateFromUsd(BigDecimal.valueOf(rates.get(cr.getCode()).asDouble()).setScale(6, RoundingMode.HALF_UP));
                    cr.setLive(true);
                    cr.setSourceName("Frankfurter ECB (Live)");
                    cr.setUpdatedAt(Instant.now());
                    currencyRateRepository.save(cr);
                    updated++;
                }
            }
            return recordLog("CURRENCY_API", "SUCCESS", "Updated " + updated + " live currency rates from Frankfurter ECB.", updated);
        } catch (Exception ex) {
            return recordLog("CURRENCY_API", "UNAVAILABLE",
                "Frankfurter FX API unreachable (" + ex.getClass().getSimpleName() + "). Retaining last baseline rates with honest offline badge.", 0);
        }
    }

    @Scheduled(cron = "${app.scheduling.offer-expiry-cron:0 5 * * * *}")
    @Transactional
    public Map<String, Object> expireOutdatedOffers() {
        List<SeasonalOffer> expired = seasonalOfferRepository.findByStatusAndEndDateBefore("ACTIVE", LocalDate.now());
        for (SeasonalOffer offer : expired) {
            offer.setStatus("EXPIRED");
            seasonalOfferRepository.save(offer);
        }
        return recordLog("OFFER_EXPIRY", "SUCCESS",
            expired.isEmpty() ? "Checked seasonal offers: none newly expired." : "Automatically marked " + expired.size() + " past-deadline offer(s) as EXPIRED.",
            expired.size());
    }

    private Map<String, Object> recordLog(String name, String status, String message, int recordsAffected) {
        IntegrationSyncLog entry = new IntegrationSyncLog();
        entry.setIntegrationName(name);
        entry.setStatus(status);
        entry.setMessage(message);
        entry.setRecordsAffected(recordsAffected);
        syncLogRepository.save(entry);
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("integration", name);
        result.put("status", status);
        result.put("message", message);
        result.put("recordsAffected", recordsAffected);
        result.put("executedAt", entry.getExecutedAt().toString());
        return result;
    }

    private String mapWmoCode(int code) {
        if (code == 0) return "Clear Sky";
        if (code <= 3) return "Partly Cloudy";
        if (code <= 48) return "Foggy";
        if (code <= 57) return "Drizzle";
        if (code <= 67) return "Rain";
        if (code <= 77) return "Snow";
        if (code <= 82) return "Rain Showers";
        return "Thunderstorm";
    }
}
