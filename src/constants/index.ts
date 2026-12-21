import type { MockAnalysisData, EnergyAnalysisRequest } from '../types';

export const REFERENCE_RATE = 38.50; // ARS por kWh (tarifa residencial promedio con subsidios 2024)

export const CURRENCY = 'ARS';
export const CURRENCY_SYMBOL = '$';
export const CURRENCY_LOCALE = 'es-AR';

export const PROPERTY_TYPES = [
  { value: 'Casa', label: 'Casa' },
  { value: 'Departamento', label: 'Departamento' },
  { value: 'PH', label: 'PH (Propiedad Horizontal)' },
  { value: 'Local comercial', label: 'Local comercial' },
] as const;

export const DISTRIBUIDORAS = [
  'Edenor',
  'Edesur',
  'Edelap',
  'EPEC (Córdoba)',
  'EPEN (Neuquén)',
  'EDEA (Mar del Plata)',
  'Otra',
] as const;

export const CATEGORY_CONFIG = {
  Eficiente: {
    color: 'primary',
    icon: 'check-circle',
    bgClass: 'bg-primary-50 border-primary-200',
    textClass: 'text-primary-800',
    badgeClass: 'bg-primary-100 text-primary-800',
    description: 'Tu consumo es óptimo. ¡Sigue así!',
  },
  Moderado: {
    color: 'amber',
    icon: 'alert-triangle',
    bgClass: 'bg-amber-50 border-amber-200',
    textClass: 'text-amber-800',
    badgeClass: 'bg-amber-100 text-amber-800',
    description: 'Hay margen de mejora. Pequeños cambios ayudan.',
  },
  Ineficiente: {
    color: 'danger',
    icon: 'alert-circle',
    bgClass: 'bg-danger-50 border-danger-200',
    textClass: 'text-danger-800',
    badgeClass: 'bg-danger-100 text-danger-800',
    description: 'Tu consumo es alto. Revisa las recomendaciones.',
  },
} as const;

export const MOCK_ANALYSES: MockAnalysisData[] = [
  {
    request: {
      consumo_kwh: 160,
      uso_horario_pico: false,
      cantidad_equipos: 4,
      tipo_inmueble: 'Departamento',
      horas_alto_consumo: 2,
    },
    response: {
      id: 'mock-1',
      fecha: new Date(Date.now() - 86400000 * 25).toISOString(),
      categoria: 'Eficiente',
      probabilidad: 0.92,
      recomendaciones: [
        'Mantené tus hábitos actuales de consumo',
        'Al renovar, elegí electrodomésticos con etiqueta A+++ (más eficientes)',
        'Aprovechá la luz natural durante el día',
        'Revisá que el termotanque no pierda calor',
      ],
      costo_estimado_mensual: 6160.00,
      consumo_kwh: 160,
    },
  },
  {
    request: {
      consumo_kwh: 245,
      uso_horario_pico: false,
      cantidad_equipos: 6,
      tipo_inmueble: 'PH',
      horas_alto_consumo: 3.5,
    },
    response: {
      id: 'mock-2',
      fecha: new Date(Date.now() - 86400000 * 18).toISOString(),
      categoria: 'Eficiente',
      probabilidad: 0.85,
      recomendaciones: [
        'Tu consumo está por debajo del promedio residencial argentino (~350 kWh/mes)',
        'Mantené los filtros del aire acondicionado limpios para sostener la eficiencia',
        'Usá regletas con interruptor para evitar consumo fantasma nocturno',
      ],
      costo_estimado_mensual: 9432.50,
      consumo_kwh: 245,
    },
  },
  {
    request: {
      consumo_kwh: 340,
      uso_horario_pico: true,
      cantidad_equipos: 7,
      tipo_inmueble: 'Casa',
      horas_alto_consumo: 5,
    },
    response: {
      id: 'mock-3',
      fecha: new Date(Date.now() - 86400000 * 12).toISOString(),
      categoria: 'Moderado',
      probabilidad: 0.76,
      recomendaciones: [
        'Corré lavarropas y lavavajillas en horario valle (22-08hs) si tenés tarifa horaria',
        'Revisá el aislamiento de ventanas y puertas (burletes, doble vidrio)',
        'Programá el aire a 24°C en verano y 20°C en invierno',
        'Desenchufá el microondas y TV cuando no los uses (standby)',
      ],
      costo_estimado_mensual: 13090.00,
      consumo_kwh: 340,
    },
  },
  {
    request: {
      consumo_kwh: 410,
      uso_horario_pico: true,
      cantidad_equipos: 9,
      tipo_inmueble: 'Casa',
      horas_alto_consumo: 6,
    },
    response: {
      id: 'mock-4',
      fecha: new Date(Date.now() - 86400000 * 6).toISOString(),
      categoria: 'Moderado',
      probabilidad: 0.81,
      recomendaciones: [
        'Evitá encender horno eléctrico, pava y aire acondicionado simultáneamente entre 18-22hs',
        'Cambiá lámparas halógenas o bajo consumo restantes por tecnología LED',
        'Configurá el termotanque eléctrico entre 55°C y 60°C o sumá un timer',
      ],
      costo_estimado_mensual: 15785.00,
      consumo_kwh: 410,
    },
  },
  {
    request: {
      consumo_kwh: 620,
      uso_horario_pico: true,
      cantidad_equipos: 12,
      tipo_inmueble: 'Local comercial',
      horas_alto_consumo: 9,
    },
    response: {
      id: 'mock-5',
      fecha: new Date(Date.now() - 86400000 * 2).toISOString(),
      categoria: 'Ineficiente',
      probabilidad: 0.88,
      recomendaciones: [
        'Reducí el uso de equipos pesados en horario pico (18-22hs)',
        'Cambiá a iluminación LED y poné sensores de presencia en baños/depósitos',
        'Revisá equipos en standby: desenchufá los que no uses',
        'Considerá una auditoría energética (muchas distribuidoras la ofrecen gratis)',
        'Verificá la potencia contratada: quizás pagás de más por potencia que no usás',
      ],
      costo_estimado_mensual: 23870.00,
      consumo_kwh: 620,
    },
  },
];

export const EFFICIENCY_LEVELS_INFO = [
  {
    categoria: 'Eficiente' as const,
    rango: 'Hasta ~260 kWh/mes',
    criterio: 'Bajo uso simultáneo, aprovechamiento fuera de horario pico y equipamiento eficiente.',
    impacto: 'Factura controlada y menor huella eléctrica.',
  },
  {
    categoria: 'Moderado' as const,
    rango: '261 a 450 kWh/mes',
    criterio: 'Consumo cercano al promedio residencial argentino (~350 kWh/mes) con margen de optimización.',
    impacto: 'Ajustes de hábitos pueden ahorrar entre 10% y 25% mensual.',
  },
  {
    categoria: 'Ineficiente' as const,
    rango: 'Más de 450 kWh/mes',
    criterio: 'Alta demanda en horario pico (18-22hs), muchas horas de alto consumo o equipos de climatización intensiva.',
    impacto: 'Prioridad alta de intervención y revisión tarifaria.',
  },
] as const;

export const APPLIANCE_CONSUMPTION_GUIDE = [
  { equipo: 'Aire acondicionado (3000 frigorías)', uso: '6 hs/día', kwhMes: '180 - 240 kWh' },
  { equipo: 'Termotanque eléctrico', uso: 'Continuo (termostato)', kwhMes: '120 - 180 kWh' },
  { equipo: 'Heladera con freezer (A+)', uso: '24 hs/día', kwhMes: '35 - 55 kWh' },
  { equipo: 'Horno / Anafe eléctrico', uso: '1 h/día', kwhMes: '45 - 65 kWh' },
  { equipo: 'Lavarropas automático', uso: '4 lavados/sem.', kwhMes: '15 - 25 kWh' },
  { equipo: 'Consumo fantasma (standby)', uso: 'TV, decodificador, cargadores', kwhMes: '15 - 30 kWh' },
] as const;

export const SAMPLE_CSV_CONTENT = `consumo_kwh,uso_horario_pico,cantidad_equipos,tipo_inmueble,horas_alto_consumo
185,false,5,Departamento,2
290,false,6,PH,4
380,true,8,Casa,6
590,true,12,Local comercial,9`;

export const EXAMPLE_REQUEST: EnergyAnalysisRequest = {
  consumo_kwh: 380,
  uso_horario_pico: true,
  cantidad_equipos: 8,
  tipo_inmueble: 'Casa',
  horas_alto_consumo: 6,
};

export const FORM_FIELD_HELP = {
  consumo_kwh: 'Consumo total facturado en el último mes (kWh). Lo encontrás en tu factura de Edenor/Edesur/Edelap/EPEC, etc.',
  uso_horario_pico: 'Si usás lavarropas, horno, aire acondicionado o plancha entre 18-22hs (horario pico en Argentina).',
  cantidad_equipos: 'Cantidad de artefactos eléctricos conectados (heladera, TV, PC, aires, lavarropas, microondas, etc.).',
  tipo_inmueble: 'Tipo de vivienda o local. Afecta la superficie a climatizar y el aislamiento térmico.',
  horas_alto_consumo: 'Horas al día con varios equipos encendidos a la vez (ej. cocinando + TV + aire acondicionado).',
} as const;

export const STORAGE_KEYS = {
  ANALYSES_HISTORY: 'energiai_history',
  ALERT_THRESHOLD: 'energiai_alert_threshold',
  USE_MOCKS: 'energiai_use_mocks',
} as const;

export const ALERT_DEFAULT_THRESHOLD = 450; // kWh (promedio hogar argentino ~300-400 kWh/mes)