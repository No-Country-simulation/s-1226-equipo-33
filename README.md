# EnergiAI

API que analiza el consumo eléctrico mensual de una casa, un departamento o un comercio. Lo compara con perfiles parecidos de Argentina, lo clasifica como `Eficiente`, `Moderado` o `Ineficiente`, explica por qué y propone una meta. Cualquier aplicación puede usarla. La web incluida es un ejemplo.

## Probarla con Docker

Necesitas Docker con Compose. Copia `.env.example` como `.env`, completa las dos contraseñas y `JWT_SECRET`, y ejecuta:

```bash
docker compose up -d --build
```

La primera vez tarda varios minutos. En reposo, los cuatro servicios usan cerca de 1 GB de memoria. Después abre:

- Web: `http://localhost:8088`
- Documentación de la API: `http://localhost:8088/swagger-ui.html`

Un análisis no necesita cuenta:

```bash
curl -X POST http://localhost:8088/analisis-energetico \
  -H "Content-Type: application/json" \
  -d '{"consumo_kwh":420,"uso_horario_pico":true,"cantidad_equipos":10,"tipo_inmueble":"Casa","horas_alto_consumo":8}'
```

Para detenerla usa `docker compose down`. Los datos se conservan en el volumen de MySQL. Si cambias las contraseñas de `.env` después del primer arranque, MySQL sigue usando las anteriores.

## Cómo está armada

| Servicio | Tecnología | Función |
| --- | --- | --- |
| `web` | React y Nginx | Muestra la web y envía las llamadas a la API. Es el único con un puerto público |
| `api` | Java 17 y Spring Boot | Valida, calcula costos, da recomendaciones y guarda el historial |
| `ml` | Python, FastAPI y scikit-learn | Clasifica el consumo y calcula la meta |
| `db` | MySQL 8 | Guarda usuarios, análisis y recomendaciones |

## Más detalles

- [Cómo consumir y configurar la API](backend/README.md)
- [De dónde salen los datos y qué tan bueno es el modelo](data/README.md)
- [Desarrollo de la web](frontend/README.md)
