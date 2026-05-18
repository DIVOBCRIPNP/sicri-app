import { useState, useMemo } from 'react'
import { motion } from 'framer-motion'
import { MapContainer, TileLayer, CircleMarker, Tooltip, GeoJSON, Marker } from 'react-leaflet'
import L from 'leaflet'
import { Bar, Doughnut } from 'react-chartjs-2'
import { Chart, CategoryScale, LinearScale, BarElement, ArcElement, Legend, Tooltip as CTooltip } from 'chart.js'
import { ArrowLeft, TrendingDown, ArrowUpDown, Search } from 'lucide-react'
import { DELITOS_DARK as DELITOS, darkBarOpts, darkBarHorizOpts, darkDonutOpts, ANT_COLOR } from '../utils/chartTheme'
import crimeData from '../data/crimeData.json'
import densityData from '../data/densityData.json'
import peruDepartamentos from '../data/peru_departamentos.json'
import limaDistritosGeo from '../data/lima_distritos.json'
import comisariasData from '../data/comisarias.json'
import 'leaflet/dist/leaflet.css'

const comisariaIcon = new L.DivIcon({
  className: 'comisaria-marker',
  html: '<div style="width:7px;height:7px;background:#1B3A2A;border:1.5px solid #fff;border-radius:1px;box-shadow:0 1px 2px rgba(0,0,0,.4);"></div>',
  iconSize: [7, 7],
  iconAnchor: [3.5, 3.5],
})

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

Chart.register(CategoryScale, LinearScale, BarElement, ArcElement, Legend, CTooltip)

const TABS = [
  { key: 'consolidado', label: 'CONSOLIDADO NACIONAL' },
  { key: 'regiones', label: 'REGIONES · MAPA' },
  { key: 'lima', label: 'LIMA + CALLAO' },
]

const totalAct = (r) => DELITOS.reduce((s, d) => s + (r[d.k + '_act'] || 0), 0)
const totalAnt = (r) => DELITOS.reduce((s, d) => s + (r[d.k + '_ant'] || 0), 0)
const totalDistYr = (r, yr) => DELITOS.reduce((s, d) => s + (r[d.k + '_' + yr] || 0), 0)

const nameMap = (region) => {
  if (region === 'FP VRAEM') return 'FP VRAEM'
  if (region === 'FP PUERTO INCA') return null
  let key = region.replace('REGPOL - ', 'REGPOL ')
  if (key === 'REGPOL LIMA') key = 'REGPOL LIMA CENTRO'
  return key
}

const CALLAO = ['CALLAO','BELLAVISTA','CARMEN DE LA LEGUA REYNOSO','LA PERLA','LA PUNTA','MI PERU','VENTANILLA']

function fmtFecha(fechaStr) {
  // Convert "2026-05-12" to "12/05/2026"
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

export default function DashboardDAI({ onBack }) {
  const [tab, setTab] = useState('consolidado')
  const [year, setYear] = useState(2026)
  const d = crimeData

  return (
    <div className="max-w-[1600px] mx-auto px-4 py-4 space-y-4">
      {/* Top bar */}
      <div className="flex items-center justify-between">
        <button onClick={onBack} className="flex items-center gap-2 text-text-secondary hover:text-text-primary text-sm transition-colors">
          <ArrowLeft size={16} /> Centro de Operaciones
        </button>
        <div className="text-[10px] text-text-muted">Datos al {fmtFecha(d.meta.fecha)} · {d.meta.periodo}</div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-bg-secondary rounded-lg p-1 border border-border">
        {TABS.map(t => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`flex-1 py-2 text-[11px] tracking-wider font-medium rounded-md transition-all ${
              tab === t.key ? 'bg-green-header text-white border border-green-header' : 'text-text-secondary hover:text-text-primary'
            }`}>{t.label}</button>
        ))}
      </div>

      {tab === 'consolidado' && <TabConsolidado d={d} />}
      {tab === 'regiones' && <TabRegiones d={d} />}
      {tab === 'lima' && <TabLima d={d} year={year} setYear={setYear} />}
    </div>
  )
}

function KpiCard({ label, value, pct, color = 'text-primary' }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="bg-bg-card border border-border rounded-xl p-4 hover:border-border-light hover:-translate-y-0.5 hover:shadow-lg transition-all duration-200">
      <div className="text-[10px] tracking-wider text-text-muted mb-1">{label}</div>
      <div className={`text-2xl font-bold text-text-primary`}>{value.toLocaleString()}</div>
      {pct !== undefined && pct !== null && (
        <div className={`text-[11px] mt-1 flex items-center gap-1 ${Number(pct) < 0 ? 'text-green-op' : 'text-red-bright'}`}>
          <TrendingDown size={11} className={Number(pct) < 0 ? '' : 'rotate-180'} />
          {Math.abs(pct)}% vs ant.
        </div>
      )}
    </motion.div>
  )
}

function TabConsolidado({ d }) {
  const regs = d.regiones
  const [sort, setSort] = useState({ key: 'total', dir: 'desc' })
  const [showRate, setShowRate] = useState(false)

  const handleSort = (key) => {
    setSort(prev => ({ key, dir: prev.key === key && prev.dir === 'desc' ? 'asc' : 'desc' }))
  }

  const sorted = useMemo(() => {
    const arr = [...regs]
    arr.sort((a, b) => {
      let va, vb
      if (sort.key === 'total') { va = totalAct(a); vb = totalAct(b) }
      else if (sort.key === 'var') {
        const ta = totalAct(a), tp_a = totalAnt(a); va = tp_a ? ((ta - tp_a) / tp_a * 100) : 0
        const tb = totalAct(b), tp_b = totalAnt(b); vb = tp_b ? ((tb - tp_b) / tp_b * 100) : 0
      }
      else if (sort.key === 'tasa') {
        const popA = densityData[a.region]?.poblacion || 1; va = (totalAct(a) / popA) * 100000
        const popB = densityData[b.region]?.poblacion || 1; vb = (totalAct(b) / popB) * 100000
      }
      else { va = a[sort.key + '_act'] || 0; vb = b[sort.key + '_act'] || 0 }
      return sort.dir === 'desc' ? vb - va : va - vb
    })
    return arr
  }, [regs, sort])

  const totAct = regs.reduce((s, r) => s + totalAct(r), 0)
  const totAntV = regs.reduce((s, r) => s + totalAnt(r), 0)

  const barData = {
    labels: DELITOS.map(d => d.l),
    datasets: [
      { label: String(crimeData.meta.ano_ant), data: DELITOS.map(dl => regs.reduce((s, r) => s + (r[dl.k + '_ant'] || 0), 0)), backgroundColor: ANT_COLOR, borderRadius: 4 },
      { label: String(crimeData.meta.ano_act), data: DELITOS.map(dl => regs.reduce((s, r) => s + (r[dl.k + '_act'] || 0), 0)), backgroundColor: DELITOS.map(d => d.c), borderRadius: 4 },
    ]
  }

  const donutData = {
    labels: DELITOS.map(d => d.l),
    datasets: [{ data: DELITOS.map(dl => regs.reduce((s, r) => s + (r[dl.k + '_act'] || 0), 0)), backgroundColor: DELITOS.map(d => d.c), borderWidth: 0 }]
  }

  const chartOpts = { responsive: true, maintainAspectRatio: false, plugins: { legend: { labels: { color: '#8B949E', font: { size: 10 } } } },
    scales: { x: { ticks: { color: '#5C6470', font: { size: 9 } }, grid: { color: '#2B313A22' } }, y: { ticks: { color: '#5C6470', font: { size: 9 } }, grid: { color: '#2B313A33' } } } }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {DELITOS.map(dl => {
          const act = regs.reduce((s, r) => s + (r[dl.k + '_act'] || 0), 0)
          const ant = regs.reduce((s, r) => s + (r[dl.k + '_ant'] || 0), 0)
          const pct = ant ? ((act - ant) / ant * 100).toFixed(1) : null
          return <KpiCard key={dl.k} label={dl.l.toUpperCase()} value={act} pct={pct} />
        })}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-bg-card border border-border rounded-xl p-4">
          <div className="text-[11px] tracking-wider text-text-muted mb-3">COMPARATIVO POR DELITO · {d.meta.ano_ant} vs {d.meta.ano_act}</div>
          <div className="h-64"><Bar data={barData} options={darkBarOpts} /></div>
        </div>
        <div className="bg-bg-card border border-border rounded-xl p-4">
          <div className="text-[11px] tracking-wider text-text-muted mb-3">DISTRIBUCIÓN {d.meta.ano_act}</div>
          <div className="h-64"><Doughnut data={donutData} options={darkDonutOpts} /></div>
        </div>
      </div>

      {/* Table with sort + density toggle */}
      <div className="bg-bg-card border border-border rounded-xl overflow-hidden">
        <div className="p-3 border-b border-border flex items-center justify-between">
          <span className="text-[11px] tracking-wider text-text-muted font-medium">
            RESUMEN POR REGIÓN POLICIAL — 6 DELITOS DE ALTO IMPACTO · {sorted.length} REGIONES
          </span>
          <button onClick={() => setShowRate(!showRate)}
            className={`text-[10px] px-3 py-1 rounded-lg font-medium tracking-wider transition-all ${
              showRate ? 'bg-green-header text-white' : 'bg-bg-secondary border border-border text-text-secondary hover:text-text-primary'
            }`}>
            {showRate ? 'TASA x100K HAB.' : 'VALORES ABSOLUTOS'}
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-[11px]">
            <thead>
              <tr className="bg-bg-secondary border-b border-border">
                <th className="text-left px-3 py-2 text-text-muted font-medium">#</th>
                <SortableHeader label="REGIÓN" sortKey="region" currentSort={sort} onSort={handleSort} align="left" style={{ color: '#8B949E' }} />
                {DELITOS.map(dl => <SortableHeader key={dl.k} label={dl.l.toUpperCase().substring(0, 6)} sortKey={dl.k} currentSort={sort} onSort={handleSort} style={{ color: dl.c }} />)}
                <SortableHeader label="TOTAL" sortKey="total" currentSort={sort} onSort={handleSort} style={{ color: '#8B949E' }} />
                <SortableHeader label="VAR %" sortKey="var" currentSort={sort} onSort={handleSort} style={{ color: '#8B949E' }} />
                {showRate && <SortableHeader label="TASA" sortKey="tasa" currentSort={sort} onSort={handleSort} style={{ color: '#2563EB' }} />}
              </tr>
            </thead>
            <tbody>
              {sorted.map((r, i) => {
                const t = totalAct(r); const tp = totalAnt(r); const pct = tp ? ((t - tp) / tp * 100).toFixed(1) : 0
                const pop = densityData[r.region]?.poblacion || 0
                const tasa = pop ? ((t / pop) * 100000).toFixed(1) : '-'
                return (
                  <tr key={i} className="border-b border-border/50 hover:bg-bg-card-hover transition-colors">
                    <td className="px-3 py-2 text-text-muted">{i + 1}</td>
                    <td className="px-3 py-2 text-text-primary font-medium">{r.region.replace('REGPOL - ', '')}</td>
                    {DELITOS.map(dl => <td key={dl.k} className="text-right px-3 py-2 text-text-secondary">{(r[dl.k + '_act'] || 0).toLocaleString()}</td>)}
                    <td className="text-right px-3 py-2 text-text-primary font-semibold">{t.toLocaleString()}</td>
                    <td className={`text-right px-3 py-2 font-medium ${Number(pct) < 0 ? 'text-green-op' : 'text-red-bright'}`}>{Number(pct) > 0 ? '+' : ''}{pct}%</td>
                    {showRate && <td className="text-right px-3 py-2 text-blue-600 font-medium">{tasa}</td>}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </motion.div>
  )
}

function TabRegiones({ d }) {
  const regs = d.regiones
  const sorted = [...regs].sort((a, b) => totalAct(b) - totalAct(a))
  const maxVal = Math.max(...regs.map(r => totalAct(r)))

  const getCoords = (region) => {
    const key = nameMap(region)
    if (!key) return null
    const c = d.centroids[key]
    return c ? [c.lat, c.lng] : null
  }

  const barData = {
    labels: sorted.map(r => r.region.replace('REGPOL - ', '')),
    datasets: [{
      label: 'Total DAI ' + d.meta.ano_act,
      data: sorted.map(r => totalAct(r)),
      backgroundColor: sorted.map((r) => {
        const val = totalAct(r)
        const ratio = val / maxVal
        if (ratio > 0.7) return '#7F1D1D'
        if (ratio > 0.4) return '#C1121F'
        if (ratio > 0.2) return '#E63946'
        return '#F97316'
      }),
      borderRadius: 3,
    }]
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
      {/* Map */}
      <div className="bg-bg-card border border-border rounded-xl overflow-hidden">
        <div className="p-3 border-b border-border text-[11px] tracking-wider text-text-muted">MAPA NACIONAL POR REGIÓN POLICIAL — TOTAL DAI {d.meta.ano_act}</div>
        <div className="h-[500px] relative">
          <MapContainer center={[-9.19, -75.01]} zoom={5} style={{ height: '100%', width: '100%' }} zoomControl={true} attributionControl={false}>
            <TileLayer url="https://{s}.basemaps.cartocdn.com/light_nolabels/{z}/{x}/{y}{r}.png" />
            <GeoJSON data={peruDepartamentos} style={deptBaseStyle} />
            {regs.map((r, i) => {
              const coords = getCoords(r.region)
              if (!coords) return null
              const total = totalAct(r)
              const radius = 6 + (total / maxVal) * 35
              const colors = getIntensityColor(total, maxVal)
              return (
                <CircleMarker key={i} center={coords} radius={radius}
                  pathOptions={{ color: '#fff', fillColor: colors.fill, fillOpacity: .6, weight: 1.5 }}>
                  <Tooltip direction="top" className="!bg-bg-card !text-text-primary !border-border !text-[11px] !rounded-lg !px-3 !py-2">
                    <strong>{r.region.replace('REGPOL - ', '')}</strong><br />
                    {DELITOS.map(dl => `${dl.l}: ${(r[dl.k + '_act'] || 0).toLocaleString()}`).join(' · ')}
                    <br /><strong>Total: {total.toLocaleString()}</strong>
                  </Tooltip>
                </CircleMarker>
              )
            })}
          </MapContainer>
          <MapLegend maxVal={maxVal} />
        </div>
      </div>

      {/* Ranking Bar */}
      <div className="bg-bg-card border border-border rounded-xl p-4">
        <div className="text-[11px] tracking-wider text-text-muted mb-3">RANKING REGIONAL — TOTAL DAI {d.meta.ano_act}</div>
        <div className="h-[600px]">
          <Bar data={barData} options={{
            responsive: true, maintainAspectRatio: false, indexAxis: 'y',
            plugins: { legend: { display: false } },
            scales: { x: { ticks: { color: '#5C6470', font: { size: 9 } }, grid: { color: '#2B313A33' } }, y: { ticks: { color: '#8B949E', font: { size: 9 } }, grid: { display: false } } }
          }} />
        </div>
      </div>
    </motion.div>
  )
}

function TabLima({ d, year, setYear }) {
  const dists = d.distritos
  const limaD = dists.filter(x => !CALLAO.includes(x.distrito))
  const callaoD = dists.filter(x => CALLAO.includes(x.distrito))
  const [sort, setSort] = useState({ key: 'total', dir: 'desc' })
  const [showCom, setShowCom] = useState(false)
  const [searchCom, setSearchCom] = useState('')

  const handleSort = (key) => {
    setSort(prev => ({ key, dir: prev.key === key && prev.dir === 'desc' ? 'asc' : 'desc' }))
  }

  const sorted = useMemo(() => {
    const arr = [...dists]
    arr.sort((a, b) => {
      let va, vb
      if (sort.key === 'total') { va = totalDistYr(a, year); vb = totalDistYr(b, year) }
      else if (sort.key === 'distrito') { return sort.dir === 'desc' ? b.distrito.localeCompare(a.distrito) : a.distrito.localeCompare(b.distrito) }
      else { va = a[sort.key + '_' + year] || 0; vb = b[sort.key + '_' + year] || 0 }
      return sort.dir === 'desc' ? vb - va : va - vb
    })
    return arr
  }, [dists, sort, year])

  // Lima+Callao comisarías
  const limaCom = useMemo(() => {
    const coms = comisariasData.filter(c => c.region === 'LIMA' || c.region === 'CALLAO')
    if (!searchCom) return coms
    const q = searchCom.toUpperCase()
    return coms.filter(c => c.nombre.toUpperCase().includes(q) || c.distrito.toUpperCase().includes(q) || c.divpol.toUpperCase().includes(q))
  }, [searchCom])

  const top20 = [...dists].sort((a, b) => totalDistYr(b, year) - totalDistYr(a, year)).slice(0, 20)
  const maxVal = Math.max(...dists.map(r => totalDistYr(r, year)))

  const totLima = limaD.reduce((s, r) => s + totalDistYr(r, year), 0)
  const totCallao = callaoD.reduce((s, r) => s + totalDistYr(r, year), 0)
  const totalAll = totLima + totCallao

  // Crime data per district name for GeoJSON coloring
  const distCrimeMap = useMemo(() => {
    const map = {}
    dists.forEach(d => { map[d.distrito.toUpperCase()] = totalDistYr(d, year) })
    return map
  }, [dists, year])

  const limaDistStyle = (feature) => {
    const name = feature.properties.NOMBDIST
    const prov = feature.properties.NOMBPROV
    const crime = distCrimeMap[name] || 0
    const isCallao = prov === 'CALLAO'
    const baseColor = isCallao ? '#F4B400' : '#C1121F'
    const opacity = crime > 0 ? 0.08 + (crime / (maxVal || 1)) * 0.4 : 0.03
    return {
      fillColor: baseColor,
      fillOpacity: opacity,
      color: isCallao ? '#D4A017' : '#888',
      weight: 1,
      opacity: 0.5,
    }
  }

  const onEachDist = (feature, layer) => {
    const name = feature.properties.NOMBDIST
    const crime = distCrimeMap[name] || 0
    layer.bindTooltip(`<strong>${name}</strong><br/>DAI: ${crime.toLocaleString()}`, { sticky: true })
  }

  const barData = {
    labels: top20.map(x => x.distrito),
    datasets: DELITOS.map(dl => ({
      label: dl.l, data: top20.map(x => x[dl.k + '_' + year] || 0),
      backgroundColor: dl.c + '99', borderColor: dl.c, borderWidth: 1, borderRadius: 2, stack: 's'
    }))
  }

  const donutData = {
    labels: ['Lima', 'Callao'],
    datasets: [{ data: [totLima, totCallao], backgroundColor: ['#C1121F', '#F4B400'], borderWidth: 0 }]
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
      {/* Year pills */}
      <div className="flex gap-2">
        {[2023, 2024, 2025, 2026].map(y => (
          <button key={y} onClick={() => setYear(y)}
            className={`px-4 py-1.5 rounded-lg text-[11px] font-medium tracking-wider transition-all ${
              year === y ? 'bg-green-header text-white' : 'bg-bg-card border border-border text-text-secondary hover:text-text-primary'
            }`}>{y}</button>
        ))}
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KpiCard label={`TOTAL LIMA+CALLAO ${year}`} value={totalAll} />
        <KpiCard label="LIMA METROPOLITANA" value={totLima} />
        <KpiCard label="CALLAO" value={totCallao} />
        <KpiCard label="DISTRITOS" value={dists.length} />
      </div>

      {/* Map + Donut */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-bg-card border border-border rounded-xl overflow-hidden">
          <div className="p-3 border-b border-border flex items-center justify-between flex-wrap gap-2">
            <span className="text-[11px] tracking-wider text-text-muted">MAPA LIMA + CALLAO — {year}</span>
            <div className="flex items-center gap-2">
              <button onClick={() => setShowCom(!showCom)}
                className={`text-[9px] px-2 py-1 rounded font-medium tracking-wider transition-all ${
                  showCom ? 'bg-green-header text-white' : 'bg-bg-secondary border border-border text-text-secondary'
                }`}>
                {showCom ? '■ COMISARÍAS' : '□ COMISARÍAS'}
              </button>
              {showCom && (
                <div className="relative">
                  <Search size={12} className="absolute left-2 top-1/2 -translate-y-1/2 text-text-muted" />
                  <input value={searchCom} onChange={e => setSearchCom(e.target.value)}
                    placeholder="Buscar comisaría..."
                    className="pl-7 pr-2 py-1 text-[10px] bg-bg-secondary border border-border rounded w-40 text-text-primary placeholder-text-muted focus:outline-none focus:border-green-header" />
                </div>
              )}
            </div>
          </div>
          <div className="h-[450px] relative">
            <MapContainer center={[-12.046, -77.043]} zoom={11} style={{ height: '100%', width: '100%' }} zoomControl={true} attributionControl={false}>
              <TileLayer url="https://{s}.basemaps.cartocdn.com/light_nolabels/{z}/{x}/{y}{r}.png" />
              {/* District boundaries */}
              <GeoJSON data={limaDistritosGeo} style={limaDistStyle} onEachFeature={onEachDist} />
              {/* Crime circles */}
              {dists.map((r, i) => {
                if (!r.lat || !r.lng) return null
                const total = totalDistYr(r, year)
                const radius = 4 + (total / (maxVal || 1)) * 25
                const colors = getIntensityColor(total, maxVal)
                return (
                  <CircleMarker key={i} center={[r.lat, r.lng]} radius={radius}
                    pathOptions={{ color: '#fff', fillColor: CALLAO.includes(r.distrito) ? '#F4B400' : colors.fill, fillOpacity: .6, weight: 1.5 }}>
                    <Tooltip direction="top" className="!bg-bg-card !text-text-primary !border-border !text-[11px] !rounded-lg !px-3 !py-2">
                      <strong>{r.distrito}</strong><br />
                      {DELITOS.map(dl => `${dl.l.substring(0,4)}: ${(r[dl.k + '_' + year] || 0)}`).join(' · ')}<br />
                      <strong>Total: {total.toLocaleString()}</strong>
                    </Tooltip>
                  </CircleMarker>
                )
              })}
              {/* Comisarías */}
              {showCom && limaCom.map((c, i) => (
                <Marker key={`lc-${i}`} position={[c.lat, c.lng]} icon={comisariaIcon}>
                  <Tooltip direction="top">
                    <strong>{c.nombre}</strong><br />
                    <span style={{fontSize:'10px'}}>{c.divpol} · {c.distrito}</span>
                  </Tooltip>
                </Marker>
              ))}
            </MapContainer>
            <MapLegend maxVal={maxVal} />
            {/* Layer info */}
            <div className="absolute top-3 right-3 z-[1000] bg-white/95 border border-border rounded-lg p-2 shadow-md space-y-0.5">
              <div className="flex items-center gap-1.5">
                <div style={{width:7,height:7,background:'#C1121F',opacity:0.3,border:'1px solid #888'}} />
                <span className="text-[9px] text-text-secondary">Lima (49 distritos)</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div style={{width:7,height:7,background:'#F4B400',opacity:0.3,border:'1px solid #D4A017'}} />
                <span className="text-[9px] text-text-secondary">Callao (7 distritos)</span>
              </div>
              {showCom && (
                <div className="flex items-center gap-1.5">
                  <div style={{width:6,height:6,background:'#1B3A2A',borderRadius:1}} />
                  <span className="text-[9px] text-text-secondary">{limaCom.length} Comisarías</span>
                </div>
              )}
            </div>
          </div>
        </div>
        <div className="bg-bg-card border border-border rounded-xl p-4">
          <div className="text-[11px] tracking-wider text-text-muted mb-3">LIMA vs CALLAO — {year}</div>
          <div className="h-[350px]">
            <Doughnut data={donutData} options={{ responsive: true, maintainAspectRatio: false, cutout: '65%',
              plugins: { legend: { position: 'bottom', labels: { color: '#8B949E', font: { size: 10 }, padding: 12 } } } }} />
          </div>
        </div>
      </div>

      {/* Bar Top 20 */}
      <div className="bg-bg-card border border-border rounded-xl p-4">
        <div className="text-[11px] tracking-wider text-text-muted mb-3">TOP 20 DISTRITOS — {year}</div>
        <div className="h-72"><Bar data={barData} options={{
          responsive: true, maintainAspectRatio: false,
          plugins: { legend: { labels: { color: '#8B949E', font: { size: 9 } } } },
          scales: { x: { stacked: true, ticks: { color: '#5C6470', font: { size: 8 }, maxRotation: 45 }, grid: { color: '#2B313A22' } }, y: { stacked: true, ticks: { color: '#5C6470', font: { size: 9 } }, grid: { color: '#2B313A33' } } }
        }} /></div>
      </div>

      {/* Table */}
      <div className="bg-bg-card border border-border rounded-xl overflow-hidden">
        <div className="p-3 border-b border-border text-[11px] tracking-wider text-text-muted">DETALLE POR DISTRITO — {year}</div>
        <div className="overflow-x-auto">
          <table className="w-full text-[11px]">
            <thead><tr className="bg-bg-secondary border-b border-border">
              <th className="text-left px-3 py-2 text-text-muted">#</th>
              <SortableHeader label="DISTRITO" sortKey="distrito" currentSort={sort} onSort={handleSort} align="left" style={{ color: '#8B949E' }} />
              {DELITOS.map(dl => <SortableHeader key={dl.k} label={dl.l.substring(0, 6).toUpperCase()} sortKey={dl.k} currentSort={sort} onSort={handleSort} style={{ color: dl.c }} />)}
              <SortableHeader label="TOTAL" sortKey="total" currentSort={sort} onSort={handleSort} style={{ color: '#8B949E' }} />
            </tr></thead>
            <tbody>
              {sorted.map((r, i) => (
                <tr key={i} className="border-b border-border/50 hover:bg-bg-card-hover transition-colors">
                  <td className="px-3 py-2 text-text-muted">{i + 1}</td>
                  <td className="px-3 py-2 text-text-primary font-medium">{r.distrito}</td>
                  {DELITOS.map(dl => <td key={dl.k} className="text-right px-3 py-2 text-text-secondary">{(r[dl.k + '_' + year] || 0).toLocaleString()}</td>)}
                  <td className="text-right px-3 py-2 text-text-primary font-semibold">{totalDistYr(r, year).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </motion.div>
  )
}
