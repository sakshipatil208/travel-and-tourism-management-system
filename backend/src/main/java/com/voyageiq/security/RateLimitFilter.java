package com.voyageiq.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

@Component
public class RateLimitFilter extends OncePerRequestFilter {

    private final int generalRpm;
    private final int authRpm;
    private final Map<String, Window> buckets = new ConcurrentHashMap<>();

    public RateLimitFilter(
        @Value("${app.rate-limit.requests-per-minute:180}") int generalRpm,
        @Value("${app.rate-limit.auth-requests-per-minute:30}") int authRpm
    ) {
        this.generalRpm = generalRpm;
        this.authRpm = authRpm;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
        throws ServletException, IOException {
        String path = request.getRequestURI();
        if (!path.startsWith("/api/")) {
            filterChain.doFilter(request, response);
            return;
        }
        boolean isAuth = path.startsWith("/api/auth/login") || path.startsWith("/api/auth/register");
        int limit = isAuth ? authRpm : generalRpm;
        String key = request.getRemoteAddr() + (isAuth ? ":auth" : ":api");
        long nowMin = System.currentTimeMillis() / 60_000L;

        Window window = buckets.compute(key, (k, existing) -> {
            if (existing == null || existing.minute != nowMin) {
                return new Window(nowMin, new AtomicInteger(1));
            }
            existing.count.incrementAndGet();
            return existing;
        });

        if (window.count.get() > limit) {
            response.setStatus(429);
            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
            response.getWriter().write("{\"error\":\"Rate limit exceeded\",\"message\":\"Too many requests. Please wait a minute and retry.\"}");
            return;
        }
        filterChain.doFilter(request, response);
    }

    private record Window(long minute, AtomicInteger count) {}
}
