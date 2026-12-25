# Datos simulados de EnergiAI

El CSV contiene 3 600 perfiles mensuales sintéticos. Se genera con Python y su biblioteca estándar desde la raíz del repositorio.

```powershell
python data/generar_dataset.py
```

La semilla por defecto es 42. Para crear otra muestra, usa `--filas`, `--semilla` y `--salida`. El CSV tiene cinco entradas con los nombres en español del contrato de Spring y una etiqueta.

| Columna | Significado |
| --- | --- |
| `consumo_kwh` | Consumo mensual positivo, en kWh, con dos decimales |
| `uso_horario_pico` | `true` si la ventana simulada se superpone con 18:00–23:00 en Buenos Aires |
| `cantidad_equipos` | Número entero de equipos |
| `tipo_inmueble` | `Departamento`, `Casa` o `Local comercial`, equivalentes en español a los tres ejemplos del Word |
| `horas_alto_consumo` | Duración entera de la ventana diaria simulada |
| `categoria` | Etiqueta supervisada |

## Criterio de etiquetado

Cada perfil tiene un consumo de referencia según su inmueble, sus equipos y sus horas de actividad. El simulador varía esa referencia hasta un 15 % en ambos sentidos para representar diferencias de potencia, ocupación y clima. Después aplica un factor de consumo entre 0,75 y 1,65. La etiqueta se asigna con ese factor frente a la referencia individual.

| Categoría | Consumo frente a su referencia simulada |
| --- | --- |
| Eficiente | Hasta el 110 % |
| Moderado | Más del 110 % y hasta el 130 % |
| Ineficiente | Más del 130 % |

Los márgenes de 10 % y 30 % son decisiones iniciales de simulación. Dan espacio para variaciones pequeñas y distinguen excesos mayores. Habría que validarlos con datos reales antes de usarlos como diagnóstico. Los parámetros de consumo de cada inmueble están en `generar_dataset.py`.

Dos inmuebles con el mismo consumo pueden tener etiquetas distintas por su referencia. El horario pico se conserva como dato de entrada y sirve para recomendar cambios de horario. El costo a R$ 0,75/kWh lo calcula Spring por separado. Los tres casos del Word se reservan para una demostración separada del entrenamiento.

## Cómo se entrena

1. En un notebook, revisar rangos, duplicados y distribución por categoría e inmueble. Separar las cinco entradas de `categoria` y crear particiones reproducibles de entrenamiento, validación y prueba, por ejemplo 70 %, 15 % y 15 %, estratificadas por categoría.
2. Con scikit-learn, convertir el booleano a 0/1 y codificar el inmueble con one-hot dentro de un pipeline. Ajustar el preprocesamiento únicamente con entrenamiento. Comparar una línea base de clase mayoritaria, regresión logística y un bosque aleatorio.
3. Seleccionar con F1 macro en validación. Medir F1 macro, precisión y exhaustividad por clase, matriz de confusión y resultados por inmueble en la partición de prueba. Una segunda semilla comprueba la estabilidad dentro del mismo simulador. Para evaluar validez en situaciones reales hacen falta datos reales.
4. Exportar el pipeline con su versión y cargarlo en `POST /predict`. La respuesta incluirá `categoria`, `probabilidad` y `modelo_version`. La probabilidad sería la estimación del modelo para la clase elegida, con calibración evaluada antes de interpretarla como confianza.

La referencia individual y el factor de consumo se generan dentro del simulador. El CSV los excluye para que el modelo aprenda con los campos disponibles en la API.

## Ejecutar el módulo

Desde la raíz del repositorio con Python 3.13. Usa el mismo entorno para entrenar y servir el artefacto.

```powershell
python -m pip install -r data/requirements.txt
python data/entrenar.py
python -m uvicorn servicio:app --app-dir data --host 127.0.0.1 --port 8000
```

También puedes abrir `entrenamiento.ipynb` en Jupyter o VS Code y ejecutar todas las celdas con ese entorno. Tanto el notebook como el script guardan `data/artefactos/modelo.joblib` y `data/artefactos/metricas.json`. La carpeta de artefactos se genera localmente. Carga únicamente el modelo generado por el equipo.

### Resultado con la semilla 42

| Modelo | F1 macro en validación |
| --- | ---: |
| Clase mayoritaria | 0,189 |
| Regresión logística | 0,715 |
| Bosque aleatorio | 0,615 |

La regresión logística obtuvo **0,707** de F1 macro en prueba y **0,724** en otra muestra simulada. De los 116 casos moderados de prueba detectó 38. Esa es la clase más difícil con las cinco entradas disponibles. La probabilidad que devuelve el servicio es la estimación del pipeline sobre este problema sintético.

En los casos de demostración, la casa de 420 kWh salió Ineficiente y el departamento de 150 kWh salió Eficiente. El comercio de 280 kWh salió Eficiente aunque el ejemplo del Word lo presenta como Moderado. El resultado queda visible en el notebook para revisar cómo calibrar el simulador.

### Contrato con Spring Boot

El servicio expone `GET /health`, `POST /predict` y Swagger en `http://127.0.0.1:8000/docs`. Ejemplo de solicitud a `/predict`:

```json
{
  "consumo_kwh": 420,
  "uso_horario_pico": true,
  "cantidad_equipos": 10,
  "tipo_inmueble": "Casa",
  "horas_alto_consumo": 8
}
```

La respuesta contiene `categoria`, `probabilidad` y `modelo_version`. FastAPI acepta los mismos tres inmuebles que ofrece el frontend. Un inmueble sin cobertura, como `PH`, recibe HTTP 422 en este servicio. El campo opcional `hora_inicio_alto_consumo` puede venir de Spring. FastAPI usa el booleano de pico ya normalizado por Spring, que también calcula el costo, genera recomendaciones y guarda el resultado en MySQL.

Para conectar el servicio con el backend local, deja FastAPI en ejecución. En otra terminal, desde la raíz del repo, configura la URL de FastAPI, un esquema existente de MySQL 8 y las credenciales de tu entorno:

```powershell
$env:ML_URL = "http://127.0.0.1:8000"
$env:SPRING_DATASOURCE_URL = "jdbc:mysql://127.0.0.1:3306/energiai"
$env:SPRING_DATASOURCE_USERNAME = "<usuario de MySQL>"
$env:SPRING_DATASOURCE_PASSWORD = "<contraseña de MySQL>"
$env:JWT_SECRET = "<clave local de al menos 32 bytes>"
mvn -f backend/pom.xml spring-boot:run
```

Si alguno de esos puertos ya está ocupado, elige otro y actualiza la URL correspondiente. Flyway crea el esquema de tablas al arrancar Spring. Desde Swagger de Spring (`http://localhost:8080/swagger-ui.html`), registra un usuario, inicia sesión y usa el `access_token` como Bearer. Envía el caso de 420 kWh a `POST /analisis-energetico` y consulta el ID devuelto con `GET /analisis-energetico/{id}`. Para comprobar que Spring usó FastAPI, revisa `modelo_version` en la respuesta. El modelo local devuelve `simulado-v1`.

El mismo POST, sin Bearer, devuelve HTTP 200 con `id: null` y calcula la predicción sin guardar el análisis. Con Bearer válido devuelve HTTP 201 y guarda el resultado en el historial de esa cuenta.

La prueba de integración con MySQL 8.0.45 aplicó Flyway V1 y obtuvo HTTP 201 para el caso de 420 kWh. Spring devolvió la misma categoría y probabilidad que FastAPI (`Ineficiente`, `0.795`) y calculó 5 horas en pico y un costo de 315,00. Se comprobó el resultado por ID, en el historial del usuario y directamente en MySQL junto con las tres recomendaciones.
