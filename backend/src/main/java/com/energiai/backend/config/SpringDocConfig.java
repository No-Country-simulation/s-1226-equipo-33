package com.energiai.backend.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springdoc.core.customizers.OpenApiCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class SpringDocConfig {

    @Bean
    public OpenApiCustomizer optionalAnalysisAuthentication() {
        return api -> {
            var path = api.getPaths().get("/analisis-energetico");
            if (path != null && path.getPost() != null) {
                path.getPost()
                        .addSecurityItem(new SecurityRequirement())
                        .addSecurityItem(new SecurityRequirement().addList("bearer"));
            }
        };
    }

    @Bean
    public OpenAPI customOpenAPI() {
        return new OpenAPI()
                .components(new Components()
                        .addSecuritySchemes("bearer",
                                new SecurityScheme()
                                        .type(SecurityScheme.Type.HTTP)
                                        .scheme("bearer")
                                        .bearerFormat("JWT")))
                .info(new Info()
                        .title("EnergiAI API")
                        .version("0.1.0")
                        .description("API REST para el análisis inteligente de consumo energético, clasificación de eficiencia, recomendaciones y estimación financiera."));
    }
}
