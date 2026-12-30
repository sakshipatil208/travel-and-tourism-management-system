package com.voyageiq.domain.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "currency_rates")
public class CurrencyRate {
    @Id
    @Column(length = 10)
    private String code;

    @Column(nullable = false, length = 80)
    private String name;

    @Column(nullable = false, length = 10)
    private String symbol;

    @Column(name = "rate_from_usd", nullable = false, precision = 14, scale = 6)
    private BigDecimal rateFromUsd;

    @Column(name = "source_name", nullable = false, length = 80)
    private String sourceName;

    @Column(name = "is_live", nullable = false)
    private boolean live = false;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getSymbol() { return symbol; }
    public void setSymbol(String symbol) { this.symbol = symbol; }
    public BigDecimal getRateFromUsd() { return rateFromUsd; }
    public void setRateFromUsd(BigDecimal rateFromUsd) { this.rateFromUsd = rateFromUsd; }
    public String getSourceName() { return sourceName; }
    public void setSourceName(String sourceName) { this.sourceName = sourceName; }
    public boolean isLive() { return live; }
    public void setLive(boolean live) { this.live = live; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
