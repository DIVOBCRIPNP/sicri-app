// ============================================================
// Paleta de colores PREMIUM para toda la app
// ============================================================
export const PALETTE = {
  hom:  '#EF4444', // rojo vivo
  ext:  '#F97316', // naranja
  sec:  '#FBBF24', // ámbar dorado
  rob:  '#60A5FA', // azul cielo
  hur:  '#94A3B8', // gris pizarra
  asa:  '#34D399', // esmeralda
}

export const DELITOS_DARK = [
  { k: 'hom', l: 'Homicidio',              c: PALETTE.hom },
  { k: 'ext', l: 'Extorsión',              c: PALETTE.ext },
  { k: 'sec', l: 'Secuestro',              c: PALETTE.sec },
  { k: 'rob', l: 'Robo',                   c: PALETTE.rob },
  { k: 'hur', l: 'Hurto',                  c: PALETTE.hur },
  { k: 'asa', l: 'Asalto y Robo de Vehículo', c: PALETTE.asa },
]

// Opciones base oscuras para Chart.js
const baseScales = {
  x: {
    ticks: { color: 'rgba(255,255,255,0.4)', font: { size: 9 } },
    grid:  { color: 'rgba(255,255,255,0.05)' },
  },
  y: {
    ticks: { color: 'rgba(255,255,255,0.4)', font: { size: 9 } },
    grid:  { color: 'rgba(255,255,255,0.05)' },
  },
}

const baseTooltip = {
  backgroundColor: 'rgba(11,15,20,0.97)',
  borderColor: 'rgba(201,169,97,0.3)',
  borderWidth: 1,
  titleColor: '#ffffff',
  bodyColor: 'rgba(255,255,255,0.7)',
  padding: 12,
  cornerRadius: 8,
}

const baseLegend = {
  labels: { color: 'rgba(255,255,255,0.55)', font: { size: 9 }, padding: 12 },
}

export const darkBarOpts = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: baseLegend,
    tooltip: { ...baseTooltip, mode: 'index', intersect: false },
  },
  scales: baseScales,
  animation: {
    duration: 800,
    easing: 'easeOutQuart',
  },
}

export const darkBarHorizOpts = {
  ...darkBarOpts,
  indexAxis: 'y',
  scales: {
    x: baseScales.x,
    y: { ...baseScales.y, grid: { display: false } },
  },
  plugins: { ...darkBarOpts.plugins, legend: { display: false } },
}

export const darkLineOpts = {
  ...darkBarOpts,
  plugins: {
    ...darkBarOpts.plugins,
    legend: { labels: { color: 'rgba(255,255,255,0.55)', font: { size: 9 } } },
  },
}

export const darkDonutOpts = {
  responsive: true,
  maintainAspectRatio: false,
  cutout: '65%',
  plugins: {
    legend: { position: 'bottom', labels: { color: 'rgba(255,255,255,0.55)', font: { size: 9 }, padding: 10 } },
    tooltip: baseTooltip,
  },
  animation: { animateRotate: true, duration: 1000 },
}

// Colores del año anterior (barras comparativas)
export const ANT_COLOR   = 'rgba(255,255,255,0.12)'
export const ANT_COLOR_B = 'rgba(255,255,255,0.08)'
