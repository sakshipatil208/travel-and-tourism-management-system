package com.voyageiq.domain.repository;

import com.voyageiq.domain.entity.Region;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface RegionRepository extends JpaRepository<Region, Long> {
    List<Region> findByCountryIso2IgnoreCaseOrderByNameAsc(String iso2);
    List<Region> findByCountryIdOrderByNameAsc(Long countryId);
    List<Region> findAllByOrderByGrowthRatePctDesc();
}
