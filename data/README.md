# Datos y modelo de EnergiAI

El modelo clasifica un consumo mensual comparándolo con el de perfiles parecidos de Argentina. Usa hogares reales de una encuesta del INDEC y comercios simulados a partir de un promedio del ENRE.

## Fuentes

| Grupo | Filas | Origen |
| --- | ---: | --- |
| Hogares | 5.494 | **Reales.** [ENGHo 2017-2018 del INDEC](https://www.indec.gob.ar/indec/web/Institucional-Indec-BasesDeDatos-4): kWh, tipo de vivienda, equipos y horas de uso |
| Comercios | 2.500 | **Simulados.** Ajustados a 471 kWh al mes, el promedio de los 591.213 comercios de tarifa general de Edenor y Edesur ([ENRE, 2021](https://www.argentina.gob.ar/sites/default/files/if-2021-127055321-apn-directorioenre.pdf), cuadro 2) |

No encontramos una encuesta argentina pública con kWh, equipos y horas por comercio. Por eso sus filas son simuladas y sus métricas se informan aparte.

Fuente del dato primario: INDEC, Encuesta Nacional de Gastos de los Hogares 2017-2018. La elaboración es propia y el INDEC no es responsable de ella.

## Dataset

`generar_dataset.py` y `consumo_simulado.csv` son de la primera versión y ya no se usan.

`consumo_argentina.csv` se arma con `preparar_datos.py`, que descarga los archivos del INDEC a `data/crudos/` (fuera de Git) si todavía no están.

| Columna | Significado |
| --- | --- |
| `consumo_kwh` | Consumo mensual |
| `cantidad_equipos` | Artefactos eléctricos en uso, sin lámparas |
| `tipo_inmueble` | `Departamento`, `Casa` o `Local comercial` |
| `horas_alto_consumo` | Suma de horas diarias de aire, estufa, horno, anafe eléctricos y plancha, con tope de 24 |
| `consumo_esperado_kwh` | Consumo esperado para un perfil parecido. No es una entrada del modelo |
| `categoria` | Etiqueta |
| `origen` | `engho_indec` (real) o `simulado_enre` |

### Limpieza de los hogares

La encuesta tiene 21.547 hogares. Muchos no declararon los kWh o anotaron valores como "1". Quedan las casas y departamentos con red eléctrica, una sola factura no imputada, entre 20 y 3.000 kWh y un precio de 0,80 a 8 pesos por kWh, que sirve para detectar errores de carga.

### Categorías

Para cada hogar se estima cuánto se espera que consuma según su zona, la época, las personas y sus equipos. Esa estimación la hace un modelo que no vio a ese hogar.

| Categoría | Consumo frente al esperado |
| --- | --- |
| Eficiente | Menos del 80 % |
| Moderado | Entre 80 % y 125 % |
| Ineficiente | Más del 125 % |

Los límites son una decisión del equipo. En los comercios se aplica el mismo criterio, con el efecto de equipos y horas medido en los hogares.

El horario pico no entra al modelo porque la encuesta no lo registra. La API lo usa para calcular las horas en pico y dar recomendaciones.

## Resultados

La prueba usa filas que no participaron en el entrenamiento ni en la elección del modelo.

| Prueba | Filas | F1 macro | Exactitud |
| --- | ---: | ---: | ---: |
| Hogares reales | 825 | **0,737** | 76,6 % |
| Comercios simulados | 375 | 0,785 | 80,5 % |

Sobre esos mismos 825 hogares, el modelo anterior (`simulado-v1`, entrenado solo con datos simulados) obtiene como máximo 0,549. En `Moderado`, la clase más difícil, el modelo actual detecta el 52 % de los casos y el anterior el 8 %. Parte de la diferencia se debe a que el anterior usaba otros límites (110 % y 130 %).

Se eligió la regresión logística por F1 macro en validación: 0,724, frente a 0,710 del bosque aleatorio y 0,189 de la clase mayoritaria.

| Ejemplo del Word | Resultado |
| --- | --- |
| Casa, 420 kWh, 10 equipos, 8 h | Ineficiente (0,632) |
| Departamento, 150 kWh, 6 equipos, 3 h | Moderado (0,531) |
| Local comercial, 280 kWh, 12 equipos, 5 h | Moderado (0,567) |

## Cómo se explica un resultado

Una regresión estima el consumo habitual con los datos que pide la API, sin mirar el consumo ingresado. En la prueba, la diferencia con ese valor lleva a la misma categoría que el clasificador en el 97,8 % de los casos. En el resto, el caso está cerca de un límite.

La meta se busca con el propio clasificador: es el mayor consumo entero que daría una categoría mejor.

## Límites

- Los hogares son de 2017-2018 y los kWh los declaró cada familia.
- Quienes informaron bien sus kWh pueden no representar a todo el país. No se aplicaron los ponderadores de la encuesta.
- El modelo no conoce la zona, la época ni cuántas personas viven, porque la API no los pide. Ahí está buena parte de su error.
- Los resultados de comercios miden la simulación, no comercios reales.

## Ejecutar

Desde la raíz del repositorio, con Python 3.13:

```powershell
python -m pip install -r data/requirements.txt
python data/entrenar.py
python -m uvicorn servicio:app --app-dir data --host 127.0.0.1 --port 8000
```

El dataset ya está incluido. Para rehacerlo desde el INDEC:

```powershell
python data/preparar_datos.py
```

`entrenamiento.ipynb` muestra el mismo proceso paso a paso. El modelo y `metricas.json` se guardan en `data/artefactos/`, fuera de Git. Carga únicamente el modelo generado por el equipo.

## Contrato con Spring Boot

El servicio expone `GET /health`, `POST /predict` y Swagger en `/docs`. Spring lo encuentra con la variable `ML_URL`.

```json
{
  "consumo_kwh": 420,
  "uso_horario_pico": true,
  "cantidad_equipos": 10,
  "tipo_inmueble": "Casa",
  "horas_alto_consumo": 8
}
```

La respuesta contiene `categoria`, `probabilidad`, `modelo_version` (`argentina-v1`), `consumo_esperado_kwh`, `categoria_objetivo` y `consumo_objetivo_kwh`. Spring calcula el costo, arma las recomendaciones y guarda el análisis. Sus variables están en [backend/README.md](../backend/README.md).
