CREATE TABLE usuario (
    id            BIGINT       AUTO_INCREMENT PRIMARY KEY,
    nombre        VARCHAR(100) NOT NULL,
    email         VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(100) NOT NULL,
    creado_en     DATETIME     NOT NULL
);

CREATE TABLE franja_horaria (
    id           INT         AUTO_INCREMENT PRIMARY KEY,
    nombre       VARCHAR(10) NOT NULL UNIQUE,
    hora_inicio  TIME        NOT NULL,
    hora_fin     TIME        NOT NULL,
    zona_horaria VARCHAR(40) NOT NULL DEFAULT 'America/Argentina/Buenos_Aires'
);
INSERT INTO franja_horaria (nombre, hora_inicio, hora_fin) VALUES
    ('pico', '18:00', '23:00'), ('valle', '23:00', '05:00'), ('resto', '05:00', '18:00');

CREATE TABLE analisis (
    id                       BIGINT        AUTO_INCREMENT PRIMARY KEY,
    usuario_id               BIGINT        NOT NULL,
    consumo_kwh              DECIMAL(10,2) NOT NULL,
    uso_horario_pico         BOOLEAN       NOT NULL,
    cantidad_equipos         INT           NOT NULL,
    tipo_inmueble            VARCHAR(30)   NOT NULL,
    horas_alto_consumo       INT           NOT NULL,
    hora_inicio_alto_consumo TIME          NULL,
    horas_en_pico            DECIMAL(4,1)  NULL,
    categoria                VARCHAR(20)   NOT NULL,
    probabilidad             DECIMAL(4,3)  NOT NULL,
    tarifa_kwh               DECIMAL(6,4)  NOT NULL,
    costo_estimado_mensual   DECIMAL(10,2) NOT NULL,
    modelo_version           VARCHAR(30)   NOT NULL,
    creado_en                DATETIME      NOT NULL,
    CONSTRAINT fk_analisis_usuario FOREIGN KEY (usuario_id) REFERENCES usuario(id),
    CONSTRAINT chk_consumo CHECK (consumo_kwh >= 0),
    CONSTRAINT chk_equipos CHECK (cantidad_equipos >= 0),
    CONSTRAINT chk_horas CHECK (horas_alto_consumo BETWEEN 0 AND 24),
    CONSTRAINT chk_categoria CHECK (categoria IN ('Eficiente','Moderado','Ineficiente')),
    CONSTRAINT chk_prob CHECK (probabilidad BETWEEN 0 AND 1),
    INDEX idx_analisis_usuario_fecha (usuario_id, creado_en)
);

CREATE TABLE recomendacion (
    id          BIGINT       AUTO_INCREMENT PRIMARY KEY,
    analisis_id BIGINT       NOT NULL,
    orden       SMALLINT     NOT NULL,
    texto       VARCHAR(300) NOT NULL,
    FOREIGN KEY (analisis_id) REFERENCES analisis(id) ON DELETE CASCADE
);
