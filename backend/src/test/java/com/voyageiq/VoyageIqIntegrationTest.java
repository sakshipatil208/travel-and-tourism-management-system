package com.voyageiq;

import com.voyageiq.domain.repository.CountryRepository;
import com.voyageiq.domain.repository.DestinationRepository;
import com.voyageiq.domain.repository.RegionRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

@SpringBootTest
@ActiveProfiles("test")
class VoyageIqIntegrationTest {

    @Autowired private CountryRepository countryRepository;
    @Autowired private RegionRepository regionRepository;
    @Autowired private DestinationRepository destinationRepository;

    @Test
    void seedsAll195Countries36IndiaRegionsAndDestinations() {
        assertEquals(195, countryRepository.count(), "Expected all 195 UN-recognized countries");
        assertEquals(36, regionRepository.findByCountryIso2IgnoreCaseOrderByNameAsc("IN").size(),
            "Expected all 28 States + 8 Union Territories of India");
        assertTrue(destinationRepository.count() >= 40, "Expected rich curated global destinations dataset");
    }
}
