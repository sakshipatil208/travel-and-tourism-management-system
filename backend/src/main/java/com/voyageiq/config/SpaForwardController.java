package com.voyageiq.config;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

/**
 * Serves the bundled Hunter React SPA for all client-side routes so the entire
 * full-stack platform runs on ONE port (http://localhost:8080) with zero separate frontend server.
 */
@Controller
public class SpaForwardController {

    @GetMapping({
        "/",
        "/auth",
        "/admin",
        "/customer",
        "/agency",
        "/hotel",
        "/operator",
        "/government",
        "/destinations",
        "/destinations/**",
        "/map",
        "/bookings",
        "/planner",
        "/wallet",
        "/ai",
        "/analytics",
        "/integrations"
    })
    public String forwardToSpa() {
        return "forward:/index.html";
    }
}
