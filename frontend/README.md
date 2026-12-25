# EnergiAI – Inteligencia para el Consumo Energético

MVP para hackathon: aplicación web que analiza el consumo eléctrico, clasifica el perfil energético, da recomendaciones y permite seguimiento temporal.

## Stack tecnológico

- **Frontend**: React + Vite + TypeScript
- **Estilos**: Tailwind CSS
- **Routing**: React Router
- **Gráficos**: Recharts
- **Iconos**: Lucide React
- **Utilidades**: clsx, date-fns (formato nativo Intl)

## Requisitos previos

- Node.js 24 y npm
- Spring Boot, MySQL y el servicio de predicción para el modo real

## Instalación y ejecución local

```bash
# 1. Clonar e instalar dependencias
cd frontend
npm ci

# 2. Configurar variables de entorno
cp .env.example .env
# Edita .env si Spring escucha en otro puerto.

# 3. Ejecutar en desarrollo
npm run dev

# La app estará en http://localhost:5173
```

## Variables de entorno

| Variable | Descripción | Valor por defecto |
|----------|-------------|-------------------|
| `VITE_API_URL` | URL base de la API REST (Spring Boot) | `http://localhost:8080` |
| `VITE_USE_MOCKS` | Activar modo demo con datos simulados | `false` |

### Modo real

Arranca FastAPI, Spring Boot y MySQL siguiendo el [README de data](../data/README.md).
Si Vite abre en otro puerto u origen, pasa el origen exacto a Spring con `CORS_ORIGINS`.
En la web puedes enviar el formulario y ver la predicción sin cuenta. Para conservarla, pulsa «Guardar en mi historial». Si necesitas iniciar sesión o crear una cuenta, la web conserva el formulario y completa el guardado al terminar la autenticación. Spring calcula de nuevo el resultado con el modelo activo al guardar.
El historial y los detalles guardados se consultan con el token de la cuenta. La carga por CSV pide sesión porque guarda cada fila procesada. La exportación a CSV está disponible en ambos modos.

### Modo demostración

Con `VITE_USE_MOCKS=true` la app funciona **sin backend**. Incluye 3 ejemplos predefinidos:
- **Eficiente**: 180 kWh, sin hora pico, 5 equipos, Departamento
- **Moderado**: 320 kWh, hora pico, 8 equipos, Casa
- **Ineficiente**: 580 kWh, hora pico, 14 equipos, Pequeño establecimiento

Verás un aviso visible "Modo demo - Datos simulados" en la interfaz.

## Estructura del proyecto

```
src/
├── components/
│   ├── ui/           # Componentes base (Button, Input, Card, Badge, Icon, Loading, States)
│   └── layout/       # Layout principal con navegación
├── pages/            # Páginas de la aplicación
│   ├── HomePage.tsx
│   ├── AnalysisPage.tsx
│   ├── ResultsPage.tsx
│   ├── HistoryPage.tsx
│   ├── DashboardPage.tsx
│   ├── SimulatorPage.tsx
│   └── CSVUploadPage.tsx
├── services/
│   ├── api.ts        # Cliente API REST + mocks
│   ├── storage.ts    # LocalStorage para historial y umbrales
│   └── csv.ts        # Parsing y validación CSV
├── hooks/
│   ├── useEnergyForm.ts   # Formulario con validación tiempo real
│   ├── useHistory.ts      # Historial de análisis
│   ├── useToast.ts        # Notificaciones toast
│   └── useAlertThreshold.ts # Umbral de alerta configurable
├── types/            # Tipos TypeScript
├── utils/            # Helpers (formato, validación, descarga)
└── constants/        # Constantes (tarifa, categorías, mocks, ayuda)
```

## Pantallas implementadas

1. **Inicio** (`/`) - Presentación, características y CTA
2. **Formulario** (`/analisis`) - 5 campos con validación tiempo real, ayuda contextual, botón "Cargar ejemplo"
3. **Resultados** (`/resultados`) - Categoría con color/icono, consumo, costo estimado y recomendaciones
4. **Historial** (`/historial`) - Análisis de la cuenta y exportación. El borrado está disponible en el historial local del modo demo.
5. **Dashboard** (`/dashboard`) - Gráficos de consumo/coste en tiempo, barras por categoría, comparación de períodos
6. **Simulador** (`/simulador`) - Calcula ahorro variando kWh (kWh × R$ 0,75)
7. **Carga CSV** (`/csv`) - Subida masiva, validación fila a fila, exportación de errores

## Accesibilidad

- Contraste WCAG AA en todos los componentes
- Etiquetas `<label>` asociadas a cada campo
- Navegación completa por teclado
- Estados de foco visibles (`focus-visible`)
- `aria-live` en toasts y alertas
- No dependencia exclusiva del color (iconos + texto)

## Responsive

- Mobile-first (breakpoints: sm 640px, md 768px, lg 1024px)
- Navegación colapsable en móvil
- Tablas con scroll horizontal en pantallas pequeñas
- Gráficos adaptativos (ResponsiveContainer)

## Despliegue en OCI Object Storage (sitio estático)

### 1. Build de producción

```bash
npm run build
# Genera carpeta dist/ con assets optimizados
```

### 2. Configurar bucket en OCI

1. En OCI Console → **Object Storage** → **Create Bucket**
   - Nombre: `energiai-frontend`
   - Tipo: **Standard**
   - Acceso público: **Enabled** (para sitio estático)

2. Subir contenido de `dist/` al bucket:
   ```bash
   # Usando OCI CLI (configurado previamente)
   oci os object put -bn energiai-frontend --file dist/index.html --name index.html --content-type "text/html"
   oci os object put -bn energiai-frontend --file dist/assets/* --prefix assets/ --content-type "auto"
   # O usar la consola web: arrastrar y soltar la carpeta dist/
   ```

3. Habilitar **Static Website Hosting**:
   - Bucket → **Static Website** → **Enable**
   - Index document: `index.html`
   - Error document: `index.html` (SPA fallback)

4. (Opcional) Configurar **CDN / CloudFront** delante para HTTPS y caché.

### 3. Variables de entorno en producción

En el build, Vite inyecta las variables en tiempo de compilación. Para producción:

```bash
# .env.production
VITE_API_URL=https://api.tudominio.com
VITE_USE_MOCKS=false

npm run build
```

### 4. SPA Fallback (importante)

Como es una Single Page Application con React Router, **todas las rutas deben servir `index.html`**. En OCI Object Storage Static Website, configura:
- **Error document**: `index.html`

Esto hace que rutas como `/dashboard` o `/historial` funcionen al recargar.

## Scripts disponibles

```bash
npm run dev      # Servidor desarrollo (Vite)
npm run build    # Build producción (dist/)
npm run preview  # Preview build local
npm run lint     # ESLint (si configurado)
```

## Contrato de la API (backend Spring Boot)

```
POST   /analisis-energetico      # Crear análisis
GET    /analisis-energetico      # Listar historial
GET    /analisis-energetico/{id} # Detalle por ID
```

**Entrada:**
```json
{
  "consumo_kwh": 420,
  "uso_horario_pico": true,
  "cantidad_equipos": 10,
  "tipo_inmueble": "Casa",
  "horas_alto_consumo": 8
}
```

**Respuesta:**
```json
{
  "id": "abc123",
  "fecha": "2026-12-17T19:55:00Z",
  "categoria": "Ineficiente",
  "probabilidad": 0.81,
  "recomendaciones": ["Reducir el uso de equipos durante los horarios pico"],
  "costo_estimado_mensual": 315.00
}
```

**Tarifa de referencia:** R$ 0,75/kWh (configurable en `constants/index.ts`)

## Licencia

MIT - Desarrollado para hackathon educativo.
