import { useState, useMemo } from 'react'
import { motion } from 'framer-motion'
import { MapContainer, TileLayer, CircleMarker, Tooltip, GeoJSON } from 'react-leaflet'
import { Bar, Line } from 'react-chartjs-2'
import { Chart, CategoryScale, LinearScale, BarElement, LineElement, PointElement, Legend, Tooltip as CTooltip } from 'chart.js'
import { ArrowLeft, TrendingDown, Crosshair, ArrowUpDown } from 'lucide-react'
import { darkBarOpts, darkBarHorizOpts, darkLineOpts } from '../utils/chartTheme'
import crimeData from '../data/crimeData.json'
import densityData from '../data/densityData.json'
import peruDepartamentos from '../data/peru_departamentos.json'
import 'leaflet/dist/leaflet.css'

const DEPT_COLORS = {
  'AMAZONAS': '#2E7D32', 'ANCASH': '#1565C0', 'APURIMAC': '#6A1B9A', 'AREQUIPA': '#C62828',
  'AYACUCHO': '#EF6C00', 'CAJAMARCA': '#00838F', 'CALLAO': '#AD1457', 'CUSCO': '#4E342E',
  'HUANCAVELICA': '#283593', 'HUANUCO': '#558B2F', 'ICA': '#00695C', 'JUNIN': '#7B1FA2',
  'LA LIBERTAD': '#D84315', 'LAMBAYEQUE': '#0277BD', 'LIMA': '#37474F', 'LORETO': '#1B5E20',
  'MADRE DE DIOS': '#33691E', 'MOQUEGUA': '#880E4F', 'PASCO': '#311B92', 'PIURA': '#BF360C',
  'PUNO': '#01579B', 'SAN MARTIN': '#827717', 'TACNA': '#4A148C', 'TUMBES': '#E65100', 'UCAYALI': '#006064',
}
const deptBaseStyle = (feature) => ({
  fillColor: DEPT_COLORS[feature.properties.NOMBDEP] || '#888',
  fillOpacity: 0.08,
  color: DEPT_COLORS[feature.properties.NOMBDEP] || '#888',
  weight: 1.2,
  opacity: 0.4,
})

Chart.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, Legend, CTooltip)

const YEARS = [2023, 2024, 2025, 2026]
const COLORS8 = ['#EF4444','#F97316','#FBBF24','#34D399','#60A5FA','#A78BFA','#F472B6','#C9A961']

const nameMap = (region) => {
  if (region === 'FP VRAEM') return 'FP VRAEM'
  if (region === 'FP PUERTO INCA') return null
  // REGPOL LIMA CENTRO → centroid key matches directly
  return region
}

function fmtFecha(fechaStr) {
  if (!fechaStr) return ''
  const [y, m, d] = fechaStr.split('-')
  return `${d}/${m}/${y}`
}

function getIntensityColor(value, maxVal) {
  const ratio = Math.min(value / maxVal, 1)
  if (ratio > 0.7) return { fill: '#7F1D1D', stroke: '#991B1B' }
  if (ratio > 0.4) return { fill: '#C1121F', stroke: '#DC2626' }
  if (ratio > 0.2) return { fill: '#E63946', stroke: '#EF4444' }
  return { fill: '#F97316', stroke: '#FB923C' }
}

function MapLegend({ maxVal }) {
  const ranges = [
    { label: `> ${Math.round(maxVal * 0.7)}`, color: '#7F1D1D' },
    { label: `${Math.round(maxVal * 0.4)} - ${Math.round(maxVal * 0.7)}`, color: '#C1121F' },
    { label: `${Math.round(maxVal * 0.2)} - ${Math.round(maxVal * 0.4)}`, color: '#E63946' },
    { label: `< ${Math.round(maxVal * 0.2)}`, color: '#F97316' },
  ]
  return (
    <div className="absolute bottom-4 right-4 z-[1000] bg-white/95 border border-border rounded-lg p-2.5 shadow-md">
      <div className="text-[9px] font-medium text-text-muted tracking-wider mb-1.5">INTENSIDAD</div>
      {ranges.map((r, i) => (
        <div key={i} className="flex items-center gap-2 mb-0.5">
          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: r.color, opacity: 0.7 }} />
          <span className="text-[9px] text-text-secondary">{r.label}</span>
        </div>
      ))}
    </div>
  )
}

function SortableHeader({ label, sortKey, currentSort, onSort, align = 'right', style = {} }) {
  const isActive = currentSort.key === sortKey
  return (
    <th className={`text-${align} px-3 py-2 font-medium cursor-pointer hover:bg-bg-card-hover transition-colors select-none`}
      style={style}
      onClick={() => onSort(sortKey)}>
      <div className={`inline-flex items-center gap-1 ${align === 'right' ? 'flex-row-reverse' : ''}`}>
        <span>{label}</span>
        <ArrowUpDown size={10} className={isActive ? 'text-green-header' : 'text-text-muted/50'} />
      </div>
    </th>
  )
}

// Map REGPOL name to density key
function getDensityKey(region) {
  // hom_region has "REGPOL LIMA CENTRO" but density has "REGPOL - LIMA"
  if (region === 'REGPOL LIMA CENTRO') return 'REGPOL - LIMA'
  if (region === 'REGPOL LIMA NORTE') return 'REGPOL - LIMA NORTE'
  if (region === 'REGPOL LIMA SUR') return 'REGPOL - LIMA SUR'
  if (region.startsWith('REGPOL ')) return 'REGPOL - ' + region.replace('REGPOL ', '')
  return region
}

export default function DashboardHomicidios({ onBack }) {
  const [year, setYear] = useState(2026)
  const [sort, setSort] = useState({ key: 'hom', dir: 'desc' })
  const [showRate, setShowRate] = useState(false)
  const d = crimeData
  const hr = d.hom_region

  const handleSort = (key) => {
    setSort(prev => ({ key, dir: prev.key === key && prev.dir === 'desc' ? 'asc' : 'desc' }))
  }

  const getCoords = (region) => {
    const key = nameMap(region)
    if (!key) return null
    const c = d.centroids[key]
    return c ? [c.lat, c.lng] : null
  }

  const getVal = (r, yr) => r['hom_' + yr] || 0
  const totalYr = (yr) => hr.reduce((s, r) => s + getVal(r, yr), 0)

  const sorted = useMemo(() => {
    const arr = [...hr]
    arr.sort((a, b) => {
      let va, vb
      if (sort.key === 'hom') { va = getVal(a, year); vb = getVal(b, year) }
      else if (sort.key === 'var') {
        const prevYr = year - 1
        const va_prev = getVal(a, prevYr); va = va_prev ? ((getVal(a, year) - va_prev) / va_prev * 100) : 0
        const vb_prev = getVal(b, prevYr); vb = vb_prev ? ((getVal(b, year) - vb_prev) / vb_prev * 100) : 0
      }
      else if (sort.key === 'tasa') {
        const popA = densityData[getDensityKey(a.region)]?.poblacion || 1
        const popB = densityData[getDensityKey(b.region)]?.poblacion || 1
        va = (getVal(a, year) / popA) * 100000
        vb = (getVal(b, year) / popB) * 100000
      }
      else if (sort.key === 'region') {
        return sort.dir === 'desc' ? b.region.localeCompare(a.region) : a.region.localeCompare(b.region)
      }
      else {
        // year column
        const yr = parseInt(sort.key)
        va = getVal(a, yr); vb = getVal(b, yr)
      }
      return sort.dir === 'desc' ? vb - va : va - vb
    })
    return arr
  }, [hr, sort, year])

  const maxVal = Math.max(...hr.map(r => getVal(r, year)), 1)
  const totAct = totalYr(year)
  const totPrev = year > 2023 ? totalYr(year - 1) : null
  const pct = totPrev ? ((totAct - totPrev) / totPrev * 100).toFixed(1) : null

  // Top 8 for trend lines
  const top8 = [...hr].sort((a, b) => getVal(b, 2026) - getVal(a, 2026)).slice(0, 8)

  const trendData = {
    labels: YEARS.map(String),
    datasets: top8.map((r, i) => ({
      label: r.region.replace('REGPOL ', ''),
      data: YEARS.map(yr => getVal(r, yr)),
      borderColor: COLORS8[i], backgroundColor: 'transparent', borderWidth: 2, pointRadius: 4, tension: .3,
    }))
  }

  const barSorted = [...hr].sort((a, b) => getVal(b, year) - getVal(a, year))
  const barData = {
    labels: barSorted.map(r => r.region.replace('REGPOL ', '')),
    datasets: [{ label: 'Homicidios ' + year, data: barSorted.map(r => getVal(r, year)),
      backgroundColor: barSorted.map((r) => {
        const val = getVal(r, year)
        const ratio = val / maxVal
        if (ratio > 0.7) return '#7F1D1D'
        if (ratio > 0.4) return '#C1121F'
        if (ratio > 0.2) return '#E63946'
        return '#F97316'
      }), borderRadius: 3 }]
  }

  return (
    <div className="max-w-[1600px] mx-auto px-4 py-4 space-y-4">
      <div className="flex items-center justify-between">
        <button onClick={onBack} className="flex items-center gap-2 text-text-secondary hover:text-text-primary text-sm transition-colors">
          <ArrowLeft size={16} /> Centro de Operaciones
        </button>
        <div className="text-[10px] text-text-muted">Fuente: DIVCOP — COMOPPOL PNP · Datos al {fmtFecha(d.meta.fecha)}</div>
      </div>

      {/* Year pills */}
      <div className="flex gap-2">
        {YEARS.map(y => (
          <button key={y} onClick={() => setYear(y)}
            className={`px-4 py-1.5 rounded-lg text-[11px] font-medium tracking-wider transition-all ${
              year === y ? 'bg-green-header text-white' : 'bg-bg-card border border-border text-text-secondary hover:text-text-primary'
            }`}>{y}</button>
        ))}
      </div>

      {/* KPIs */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-gradient-to-r from-red-inst/15 to-bg-card border border-red-inst/20 rounded-xl p-4 glow-red">
          <div className="flex items-center gap-2 mb-1"><Crosshair size={14} className="text-red-inst" /><span className="text-[10px] tracking-wider text-text-muted">HOMICIDIOS {year}</span></div>
          <div className="text-3xl font-bold text-text-primary">{totAct.toLocaleString()}</div>
          {pct !== null && (
            <div className={`text-[11px] mt-1 flex items-center gap-1 ${Number(pct) < 0 ? 'text-green-op' : 'text-red-bright'}`}>
              <TrendingDown size={11} className={Number(pct) < 0 ? '' : 'rotate-180'} /> {Math.abs(pct)}% vs {year - 1}
            </div>
          )}
        </div>
        <div className="bg-bg-card border border-border rounded-xl p-4">
          <div className="text-[10px] tracking-wider text-text-muted mb-1">REGIONES</div>
          <div className="text-3xl font-bold text-text-primary">{hr.length}</div>
          <div className="text-[10px] text-text-muted mt-1">Policiales</div>
        </div>
        <div className="bg-bg-card border border-border rounded-xl p-4">
          <div className="text-[10px] tracking-wider text-text-muted mb-1">REGIÓN MÁS AFECTADA</div>
          <div className="text-lg font-bold text-text-primary">{barSorted[0]?.region.replace('REGPOL ', '')}</div>
          <div className="text-[10px] text-red-bright mt-1">{getVal(barSorted[0], year)} homicidios</div>
        </div>
        <div className="bg-bg-card border border-border rounded-xl p-4">
          <div className="text-[10px] tracking-wider text-text-muted mb-1">PROMEDIO DIARIO</div>
          <div className="text-3xl font-bold text-text-primary">{(totAct / 129).toFixed(1)}</div>
          <div className="text-[10px] text-text-muted mt-1">Víctimas/día ({d.meta.periodo})</div>
        </div>
      </motion.div>

      {/* Map */}
      <div className="bg-bg-card border border-border rounded-xl overflow-hidden">
        <div className="p-3 border-b border-border text-[11px] tracking-wider text-text-muted">MAPA DE HOMICIDIOS POR REGIÓN POLICIAL — {year}</div>
        <div className="h-[500px] relative">
          <MapContainer center={[-9.19, -75.01]} zoom={5} style={{ height: '100%', width: '100%' }} zoomControl={true} attributionControl={false}>
            <TileLayer url="https://{s}.basemaps.cartocdn.com/light_nolabels/{z}/{x}/{y}{r}.png" />
            <GeoJSON data={peruDepartamentos} style={deptBaseStyle} />
            {hr.map((r, i) => {
              const coords = getCoords(r.region)
              if (!coords) return null
              const v = getVal(r, year)
              const radius = 5 + (v / maxVal) * 35
              const colors = getIntensityColor(v, maxVal)
              return (
                <CircleMarker key={i} center={coords} radius={radius}
                  pathOptions={{ color: colors.stroke, fillColor: colors.fill, fillOpacity: .55, weight: 1.5 }}>
                  <Tooltip direction="top" className="!bg-bg-card !text-text-primary !border-border !text-[11px] !rounded-lg !px-3 !py-2">
                    <strong>{r.region.replace('REGPOL ', '')}</strong><br />
                    {YEARS.map(yr => `${yr}: ${getVal(r, yr)}`).join(' · ')}
                  </Tooltip>
                </CircleMarker>
              )
            })}
          </MapContainer>
          <MapLegend maxVal={maxVal} />
        </div>
      </div>

      {/* Trend + Bar */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-bg-card border border-border rounded-xl p-4">
          <div className="text-[11px] tracking-wider text-text-muted mb-3">EVOLUCIÓN TOP 8 REGIONES — 2023 a 2026</div>
          <div className="h-72"><Line data={trendData} options={darkLineOpts} /></div>
        </div>
        <div className="bg-bg-card border border-border rounded-xl p-4">
          <div className="text-[11px] tracking-wider text-text-muted mb-3">RANKING — HOMICIDIOS {year}</div>
          <div className="h-72"><Bar data={barData} options={darkBarHorizOpts} /></div>
        </div>
      </div>

      {/* Table with sort + density */}
      <div className="bg-bg-card border border-border rounded-xl overflow-hidden">
        <div className="p-3 border-b border-border flex items-center justify-between">
          <span className="text-[11px] tracking-wider text-text-muted font-medium">DETALLE POR REGIÓN POLICIAL</span>
          <button onClick={() => setShowRate(!showRate)}
            className={`text-[10px] px-3 py-1 rounded-lg font-medium tracking-wider transition-all ${
              showRate ? 'bg-green-header text-white' : 'bg-bg-secondary border border-border text-text-secondary hover:text-text-primary'
            }`}>
            {showRate ? 'TASA x100K HAB.' : 'VALORES ABSOLUTOS'}
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-[11px]">
            <thead><tr className="bg-bg-secondary border-b border-border">
              <th className="text-left px-3 py-2 text-text-muted">#</th>
              <SortableHeader label="REGIÓN" sortKey="region" currentSort={sort} onSort={handleSort} align="left" style={{ color: '#8B949E' }} />
              {YEARS.map(yr => <SortableHeader key={yr} label={String(yr)} sortKey={String(yr)} currentSort={sort} onSort={handleSort} style={{ color: '#8B949E' }} />)}
              <SortableHeader label="VAR %" sortKey="var" currentSort={sort} onSort={handleSort} style={{ color: '#8B949E' }} />
              {showRate && <SortableHeader label="TASA" sortKey="tasa" currentSort={sort} onSort={handleSort} style={{ color: '#2563EB' }} />}
            </tr></thead>
            <tbody>
              {sorted.map((r, i) => {
                const v25 = getVal(r, 2025); const v26 = getVal(r, 2026)
                const varPct = v25 ? ((v26 - v25) / v25 * 100).toFixed(1) : 0
                const pop = densityData[getDensityKey(r.region)]?.poblacion || 0
                const tasa = pop ? ((getVal(r, year) / pop) * 100000).toFixed(1) : '-'
                return (
                  <tr key={i} className="border-b border-border/50 hover:bg-bg-card-hover transition-colors">
                    <td className="px-3 py-2 text-text-muted">{i + 1}</td>
                    <td className="px-3 py-2 text-text-primary font-medium">{r.region.replace('REGPOL ', '')}</td>
                    {YEARS.map(yr => <td key={yr} className={`text-right px-3 py-2 ${yr === year ? 'text-text-primary font-semibold' : 'text-text-secondary'}`}>{getVal(r, yr)}</td>)}
                    <td className={`text-right px-3 py-2 font-medium ${Number(varPct) < 0 ? 'text-green-op' : 'text-red-bright'}`}>{Number(varPct) > 0 ? '+' : ''}{varPct}%</td>
                    {showRate && <td className="text-right px-3 py-2 text-blue-600 font-medium">{tasa}</td>}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
