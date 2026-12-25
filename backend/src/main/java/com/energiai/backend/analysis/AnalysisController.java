package com.energiai.backend.analysis;

import com.energiai.backend.analysis.dto.AnalysisRequest;
import com.energiai.backend.analysis.dto.AnalysisResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.util.UriComponentsBuilder;

import java.net.URI;
import java.util.List;

@RestController
@RequestMapping("/analisis-energetico")
@Tag(name = "Análisis energético", description = "Análisis de consumo e historial del usuario")
public class AnalysisController {

    private final AnalysisService analysisService;

    public AnalysisController(AnalysisService analysisService) {
        this.analysisService = analysisService;
    }

    @PostMapping
    @Operation(summary = "Analiza el consumo",
            description = "Sin token devuelve una vista previa (200). Con Bearer guarda el análisis en la cuenta (201).")
    public ResponseEntity<AnalysisResponse> analyze(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody AnalysisRequest request,
            UriComponentsBuilder uriBuilder
    ) {
        if (jwt == null) {
            return ResponseEntity.ok(analysisService.preview(request));
        }
        AnalysisResponse result = analysisService.analyze(extractUserId(jwt), request);
        URI uri = uriBuilder.path("/analisis-energetico/{id}").buildAndExpand(result.id()).toUri();
        return ResponseEntity.created(uri).body(result);
    }

    @GetMapping("/mis-analisis")
    @SecurityRequirement(name = "bearer")
    @Operation(summary = "Historial del usuario autenticado")
    public ResponseEntity<List<AnalysisResponse>> history(@AuthenticationPrincipal Jwt jwt) {
        return ResponseEntity.ok(analysisService.getHistory(extractUserId(jwt)));
    }

    @GetMapping("/{id}")
    @SecurityRequirement(name = "bearer")
    @Operation(summary = "Consulta un análisis propio")
    public ResponseEntity<AnalysisResponse> findById(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(analysisService.findById(id, extractUserId(jwt)));
    }

    private Long extractUserId(Jwt jwt) {
        return Long.valueOf(jwt.getSubject());
    }
}

