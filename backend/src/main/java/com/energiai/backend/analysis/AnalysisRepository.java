package com.energiai.backend.analysis;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AnalysisRepository extends JpaRepository<Analysis, Long> {

    @EntityGraph(attributePaths = "recommendations")
    List<Analysis> findByUserIdOrderByCreatedAtDesc(Long userId);

    @EntityGraph(attributePaths = "recommendations")
    Optional<Analysis> findByIdAndUserId(Long id, Long userId);
}

