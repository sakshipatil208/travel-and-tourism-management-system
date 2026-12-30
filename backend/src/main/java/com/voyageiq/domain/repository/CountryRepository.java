package com.voyageiq.domain.repository;

import com.voyageiq.domain.entity.Country;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface CountryRepository extends JpaRepository<Country, Long> {
    Optional<Country> findByIso2IgnoreCase(String iso2);
    List<Country> findByContinentIgnoreCaseOrderByNameAsc(String continent);
    List<Country> findAllByOrderByNameAsc();
}
