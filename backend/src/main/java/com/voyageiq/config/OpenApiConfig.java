package com.voyageiq.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.client.RestClient;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI voyageIqOpenApi() {
        final String schemeName = "BearerJWT";
        return new OpenAPI()
            .info(new Info()
                .title("VoyageIQ Smart Travel & Tourism API")
                .version("1.0.0")
                .description("AI-Powered Smart Travel & Tourism Management System covering 6 role-based dashboards, 195 UN countries, 36 India states/UTs, bookings, AI decision intelligence, automated sync jobs, and PDF/Excel exports.")
                .contact(new Contact().name("VoyageIQ Engineering").email("admin@voyageiq.com")))
            .addSecurityItem(new SecurityRequirement().addList(schemeName))
            .components(new Components().addSecuritySchemes(schemeName,
                new SecurityScheme()
                    .name(schemeName)
                    .type(SecurityScheme.Type.HTTP)
                    .scheme("bearer")
                    .bearerFormat("JWT")));
    }

    @Bean
    public RestClient restClient() {
        return RestClient.builder().build();
    }
}
