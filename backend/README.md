# API de EnergiAI

API REST que analiza un consumo eléctrico y devuelve categoría, recomendaciones y costo estimado. La puede usar cualquier cliente que envíe JSON por HTTP. El frontend del repositorio es uno de ellos.

## Usarla

Analizar no requiere cuenta. La respuesta es una vista previa que no se guarda.

```bash
curl -X POST http://localhost:8080/analisis-energetico \
  -H "Content-Type: application/json" \
  -d '{"consumo_kwh":420,"uso_horario_pico":true,"cantidad_equipos":10,"tipo_inmueble":"Casa","horas_alto_consumo":8}'
```

| Método y ruta | Token | Qué hace |
| --- | --- | --- |
| `POST /auth/registro` | No | Crea la cuenta con `nombre`, `email` y `password`. Devuelve `access_token` |
| `POST /auth/login` | No | Devuelve `access_token` |
| `POST /analisis-energetico` | Opcional | Sin token responde 200 con `id: null`. Con token guarda y responde 201 |
| `GET /analisis-energetico/{id}` | Sí | Consulta un análisis propio |
| `GET /analisis-energetico/mis-analisis` | Sí | Historial de la cuenta |

El token va en `Authorization: Bearer <access_token>` y dura dos horas. La documentación interactiva está en `/swagger-ui.html` y el contrato OpenAPI en `/v3/api-docs`.

### Campos de entrada

| Campo | Valor |
| --- | --- |
| `consumo_kwh` | Consumo mensual, cero o mayor, con hasta dos decimales |
| `uso_horario_pico` | `true` o `false` |
| `cantidad_equipos` | Artefactos eléctricos en uso, sin lámparas ni cargadores. Entero, cero o mayor |
| `tipo_inmueble` | `Casa`, `Departamento` o `Local comercial` |
| `horas_alto_consumo` | Suma de horas diarias de los equipos de más potencia (aire, estufa, horno o anafe eléctricos, plancha). Entero de 0 a 24 |
| `hora_inicio_alto_consumo` | Opcional, `HH:mm` de Buenos Aires. Si se envía, la API calcula el uso en pico (18:00 a 23:00) |

La categoría compara el consumo con el de perfiles parecidos: `Eficiente` por debajo del 80 %, `Moderado` entre 80 % y 125 %, e `Ineficiente` por encima. El [módulo de datos](../data/README.md) explica las fuentes argentinas y las métricas.

`probabilidad` es la estimación del modelo para la categoría devuelta, de 0 a 1. Por debajo de 0,6 conviene presentar el resultado como orientativo.

### Diagnóstico

La respuesta incluye `diagnostico`, que explica la categoría:

```json
"diagnostico": {
  "resumen": "Tu consumo es 39 % mayor que el de un perfil parecido (301 kWh al mes). Si bajas a 371 kWh, pasarías a Moderado.",
  "consumo_esperado_kwh": 301.34,
  "diferencia_porcentaje": 39,
  "categoria_objetivo": "Moderado",
  "consumo_objetivo_kwh": 371,
  "ahorro_mensual_estimado": 36.75
}
```

La meta es el mayor consumo entero con el que el modelo daría una categoría mejor, sin cambiar los demás datos. Si el resultado ya es `Eficiente`, los tres campos de la meta son nulos.

No se guarda en la base. `GET /analisis-energetico/{id}` lo vuelve a calcular con los datos guardados. `diagnostico` es nulo en el historial, sin `ML_URL`, y al consultar un análisis si el modelo no responde o cambió de versión.

Para simular un cambio, envía el mismo `POST` sin token con los valores nuevos. No se guarda nada.

### Errores

Un dato inválido responde 400 con una lista de `campo` y `mensaje`. Los demás errores devuelven `status`, `error`, `mensaje` y `timestamp`, salvo el 401 por token ausente o vencido, que llega sin cuerpo.

| Código | Motivo |
| --- | --- |
| 400 | Datos o formato inválidos |
| 401 | Credenciales incorrectas, o token ausente o vencido |
| 404 | El análisis o la ruta no existe, o el análisis es de otra cuenta |
| 409 | El correo ya está registrado |
| 503 | El servicio de predicción no responde |

## Configurarla

Con Docker, el [README general](../README.md) la levanta completa. Sin Docker requiere Java 17 y MySQL 8. Flyway crea las tablas al arrancar.

| Variable | Uso |
| --- | --- |
| `JWT_SECRET` | Obligatoria, mínimo 32 caracteres |
| `DB_PASSWORD` | Contraseña de MySQL |
| `DB_USERNAME` | Usuario de MySQL. Por defecto `root` |
| `DB_URL` | Por defecto `jdbc:mysql://localhost:3306/energiai` |
| `ML_URL` | URL del servicio de predicción. Sin ella se usan reglas provisionales |
| `CORS_ORIGINS` | Orígenes web permitidos, separados por comas. Con `*` acepta cualquiera |

Los pasos para levantarla con el modelo están en el [README de data](../data/README.md).
