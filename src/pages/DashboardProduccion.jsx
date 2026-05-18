import { useState, useMemo } from 'react'
import { motion } from 'framer-motion'
import { Bar } from 'react-chartjs-2'
import { Chart, CategoryScale, LinearScale, BarElement, Legend, Tooltip as CTooltip } from 'chart.js'
import { ArrowLeft, Shield, Users, Target, Package, Swords, Banknote, ArrowUpDown } from 'lucide-react'
import { darkBarOpts } from '../utils/chartTheme'
import prodData from '../data/prodData.json'
import densityData from '../data/densityData.json'

Chart.register(CategoryScale, LinearScale, BarElement, Legend, CTooltip)

const TABS = [
  { key: 'operativos', label: 'OPERATIVOS' },
  { key: 'detenidos', label: 'DETENIDOS' },
  { key: 'produccion', label: 'DECOMISO E INCAUTACIÓN' },
]

function fmt(n) { return typeof n === 'number' ? n.toLocaleString('es-PE', { maximumFractionDigits: 1 }) : '0' }
function fmtMoney(n) { return 'S/ ' + (n || 0).toLocaleString('es-PE', { maximumFractionDigits: 0 }) }

function KpiCard({ label, value, sub, accent = '#1B3A2A', icon: Icon }) {
  return (
    <div className="bg-bg-card border border-border rounded-xl p-4 hover:shadow-md transition-all" style={{ borderLeftColor: accent, borderLeftWidth: 3 }}>
      <div className="flex items-center justify-between mb-1">
        <span className="text-[10px] tracking-wider text-text-muted font-medium">{label}</span>
        {Icon && <Icon size={14} style={{ color: accent }} />}
      </div>
      <div className="text-2xl font-bold text-text-primary">{typeof value === 'number' ? fmt(value) : value}</div>
      {sub && <div className="text-[10px] text-text-muted mt-1">{sub}</div>}
    </div>
  )
}

function SortableHeader({ label, sortKey, currentSort, onSort, align = 'right', className: extraCls = '' }) {
  const isActive = currentSort.key === sortKey
  return (
    <th className={`text-${align} px-3 py-2 font-medium cursor-pointer hover:bg-bg-card-hover transition-colors select-none ${extraCls}`}
      onClick={() => onSort(sortKey)}>
      <div className={`inline-flex items-center gap-1 ${align === 'right' ? 'flex-row-reverse' : ''}`}>
        <span>{label}</span>
        <ArrowUpDown size={10} className={isActive ? 'text-green-header' : 'text-text-muted/50'} />
      </div>
    </th>
  )
}

export default function DashboardProduccion({ onBack }) {
  const [tab, setTab] = useState('operativos')

  // Aggregate totals
  const tot = {}
  const keys = ['op_positivos','op_negativos','rq','det_peruanos','det_extranjeros','det_menores',
    'pbc_kg','cc_kg','marihuana_kg','armas_fuego','armas_blanca','bandas','contrabando',
    'dinero_incautado','celulares','dinamita','municiones','org_criminales']
  keys.forEach(k => { tot[k] = prodData.reduce((s, r) => s + (r[k] || 0), 0) })
  tot.op_total = tot.op_positivos + tot.op_negativos
  tot.det_total = tot.det_peruanos + tot.det_extranjeros
  tot.droga_total_kg = tot.pbc_kg + tot.cc_kg + tot.marihuana_kg

  // Only REGPOL + FP regions for charts
  const regpol = prodData.filter(r => r.region.startsWith('REGPOL') || r.region.startsWith('FP'))

  return (
    <div className="max-w-[1600px] mx-auto px-4 py-4 space-y-4">
      <div className="flex items-center justify-between">
        <button onClick={onBack} className="flex items-center gap-2 text-text-secondary hover:text-text-primary text-sm transition-colors">
          <ArrowLeft size={16} /> Centro de Operaciones
        </button>
        <div className="text-[10px] text-text-muted">Producción Policial · Acumulado 2026</div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-bg-secondary rounded-lg p-1 border border-border">
        {TABS.map(t => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`flex-1 py-2 text-[11px] tracking-wider font-medium rounded-md transition-all ${
              tab === t.key ? 'bg-green-header text-white' : 'text-text-secondary hover:text-text-primary'
            }`}>{t.label}</button>
        ))}
      </div>

      {tab === 'operativos' && <TabOperativos tot={tot} regpol={regpol} />}
      {tab === 'detenidos' && <TabDetenidos tot={tot} regpol={regpol} />}
      {tab === 'produccion' && <TabProduccion tot={tot} regpol={regpol} />}
    </div>
  )
}

function TabOperativos({ tot, regpol }) {
  const [sort, setSort] = useState({ key: 'total', dir: 'desc' })
  const [showRate, setShowRate] = useState(false)
  const pctPositivo = tot.op_total ? ((tot.op_positivos / tot.op_total) * 100).toFixed(1) : 0

  const handleSort = (key) => {
    setSort(prev => ({ key, dir: prev.key === key && prev.dir === 'desc' ? 'asc' : 'desc' }))
  }

  const sorted = useMemo(() => {
    const arr = [...regpol]
    arr.sort((a, b) => {
      let va, vb
      if (sort.key === 'total') { va = a.op_positivos + a.op_negativos; vb = b.op_positivos + b.op_negativos }
      else if (sort.key === 'positivos') { va = a.op_positivos; vb = b.op_positivos }
      else if (sort.key === 'negativos') { va = a.op_negativos; vb = b.op_negativos }
      else if (sort.key === 'efectividad') {
        const ta = a.op_positivos + a.op_negativos; va = ta ? a.op_positivos / ta : 0
        const tb = b.op_positivos + b.op_negativos; vb = tb ? b.op_positivos / tb : 0
      }
      else if (sort.key === 'tasa') {
        const popA = densityData[a.region]?.poblacion || 1; va = ((a.op_positivos + a.op_negativos) / popA) * 100000
        const popB = densityData[b.region]?.poblacion || 1; vb = ((b.op_positivos + b.op_negativos) / popB) * 100000
      }
      else if (sort.key === 'region') { return sort.dir === 'desc' ? b.region.localeCompare(a.region) : a.region.localeCompare(b.region) }
      else { va = 0; vb = 0 }
      return sort.dir === 'desc' ? vb - va : va - vb
    })
    return arr
  }, [regpol, sort])

  const barData = {
    labels: sorted.slice(0, 20).map(r => r.region.replace('REGPOL - ', '')),
    datasets: [
      { label: 'Positivos', data: sorted.slice(0, 20).map(r => r.op_positivos), backgroundColor: '#34D399', borderRadius: 3, stack: 's' },
      { label: 'Negativos', data: sorted.slice(0, 20).map(r => r.op_negativos), backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 3, stack: 's' },
    ]
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KpiCard label="TOTAL OPERATIVOS" value={tot.op_total} sub="Acumulado 2026" icon={Target} accent="#1B3A2A" />
        <KpiCard label="OPERATIVOS POSITIVOS" value={tot.op_positivos} sub={`${pctPositivo}% del total`} icon={Shield} accent="#2E6B3A" />
        <KpiCard label="OPERATIVOS NEGATIVOS" value={tot.op_negativos} sub={`${(100 - pctPositivo).toFixed(1)}% del total`} icon={Target} accent="#8B8B8B" />
        <KpiCard label="BANDAS DESARTICULADAS" value={tot.bandas} sub="A nivel nacional" icon={Users} accent="#C1121F" />
      </div>

      {/* Donut-like visual: positivos vs negativos */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="bg-bg-card border border-border rounded-xl p-5">
          <div className="text-[11px] tracking-wider text-text-muted mb-4">EFECTIVIDAD OPERATIVA</div>
          <div className="flex items-center gap-4">
            <div className="relative w-28 h-28">
              <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
                <circle cx="18" cy="18" r="15.9" fill="none" stroke="#D4CFC4" strokeWidth="3" />
                <circle cx="18" cy="18" r="15.9" fill="none" stroke="#2E6B3A" strokeWidth="3"
                  strokeDasharray={`${pctPositivo} ${100 - pctPositivo}`} strokeLinecap="round" />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-lg font-bold text-text-primary">{pctPositivo}%</span>
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-sm bg-green-op" />
                <span className="text-[11px] text-text-secondary">Positivos: {fmt(tot.op_positivos)}</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-sm bg-border" />
                <span className="text-[11px] text-text-secondary">Negativos: {fmt(tot.op_negativos)}</span>
              </div>
            </div>
          </div>
        </div>
        <div className="lg:col-span-2 bg-bg-card border border-border rounded-xl p-4">
          <div className="text-[11px] tracking-wider text-text-muted mb-3">OPERATIVOS POR REGIÓN — TOP 20</div>
          <div className="h-64"><Bar data={barData} options={{ ...darkBarOpts, scales: { x: { ...darkBarOpts.scales?.x, stacked: true, ticks: { ...darkBarOpts.scales?.x?.ticks, maxRotation: 45 }, grid: { display: false } }, y: { ...darkBarOpts.scales?.y, stacked: true } } }} /></div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-bg-card border border-border rounded-xl overflow-hidden">
        <div className="p-3 border-b border-border flex items-center justify-between">
          <span className="text-[11px] tracking-wider text-text-muted font-medium">DETALLE POR REGIÓN POLICIAL — OPERATIVOS</span>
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
              <SortableHeader label="REGIÓN" sortKey="region" currentSort={sort} onSort={handleSort} align="left" className="text-text-muted" />
              <SortableHeader label="POSITIVOS" sortKey="positivos" currentSort={sort} onSort={handleSort} className="text-green-op" />
              <SortableHeader label="NEGATIVOS" sortKey="negativos" currentSort={sort} onSort={handleSort} className="text-text-muted" />
              <SortableHeader label="TOTAL" sortKey="total" currentSort={sort} onSort={handleSort} className="text-text-muted" />
              <SortableHeader label="% EFECTIV." sortKey="efectividad" currentSort={sort} onSort={handleSort} className="text-text-muted" />
              {showRate && <SortableHeader label="TASA" sortKey="tasa" currentSort={sort} onSort={handleSort} className="text-blue-600" />}
            </tr></thead>
            <tbody>
              {sorted.map((r, i) => {
                const total = r.op_positivos + r.op_negativos
                const eff = total ? ((r.op_positivos / total) * 100).toFixed(1) : 0
                const pop = densityData[r.region]?.poblacion || 0
                const tasa = pop ? ((total / pop) * 100000).toFixed(1) : '-'
                return (
                  <tr key={i} className="border-b border-border/50 hover:bg-bg-card-hover transition-colors">
                    <td className="px-3 py-2 text-text-muted">{i + 1}</td>
                    <td className="px-3 py-2 text-text-primary font-medium">{r.region.replace('REGPOL - ', '')}</td>
                    <td className="text-right px-3 py-2 text-green-op font-medium">{fmt(r.op_positivos)}</td>
                    <td className="text-right px-3 py-2 text-text-secondary">{fmt(r.op_negativos)}</td>
                    <td className="text-right px-3 py-2 text-text-primary font-semibold">{fmt(total)}</td>
                    <td className="text-right px-3 py-2 text-text-secondary">{eff}%</td>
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

function TabDetenidos({ tot, regpol }) {
  const [sort, setSort] = useState({ key: 'total', dir: 'desc' })
  const [showRate, setShowRate] = useState(false)
  const pctPeruanos = tot.det_total ? ((tot.det_peruanos / tot.det_total) * 100).toFixed(1) : 0

  const handleSort = (key) => {
    setSort(prev => ({ key, dir: prev.key === key && prev.dir === 'desc' ? 'asc' : 'desc' }))
  }

  const sorted = useMemo(() => {
    const arr = [...regpol]
    arr.sort((a, b) => {
      let va, vb
      if (sort.key === 'total') { va = a.det_peruanos + a.det_extranjeros; vb = b.det_peruanos + b.det_extranjeros }
      else if (sort.key === 'peruanos') { va = a.det_peruanos; vb = b.det_peruanos }
      else if (sort.key === 'extranjeros') { va = a.det_extranjeros; vb = b.det_extranjeros }
      else if (sort.key === 'rq') { va = a.rq; vb = b.rq }
      else if (sort.key === 'menores') { va = a.det_menores; vb = b.det_menores }
      else if (sort.key === 'bandas') { va = a.bandas; vb = b.bandas }
      else if (sort.key === 'tasa') {
        const popA = densityData[a.region]?.poblacion || 1; va = ((a.det_peruanos + a.det_extranjeros) / popA) * 100000
        const popB = densityData[b.region]?.poblacion || 1; vb = ((b.det_peruanos + b.det_extranjeros) / popB) * 100000
      }
      else if (sort.key === 'region') { return sort.dir === 'desc' ? b.region.localeCompare(a.region) : a.region.localeCompare(b.region) }
      else { va = 0; vb = 0 }
      return sort.dir === 'desc' ? vb - va : va - vb
    })
    return arr
  }, [regpol, sort])

  const barData = {
    labels: sorted.slice(0, 20).map(r => r.region.replace('REGPOL - ', '')),
    datasets: [
        { label: 'Peruanos', data: sorted.slice(0, 20).map(r => r.det_peruanos), backgroundColor: '#34D399', borderRadius: 3, stack: 's' },
        { label: 'Extranjeros', data: sorted.slice(0, 20).map(r => r.det_extranjeros), backgroundColor: '#EF4444', borderRadius: 3, stack: 's' },
    ]
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <KpiCard label="TOTAL DETENIDOS" value={tot.det_total} sub="Diversos delitos" icon={Users} accent="#1B3A2A" />
        <KpiCard label="CAPTURA POR RQ" value={tot.rq} sub="Requisitoriados" icon={Target} accent="#C1121F" />
        <KpiCard label="MENORES RETENIDOS" value={tot.det_menores} sub="Menores de edad" icon={Users} accent="#F4B400" />
        <KpiCard label="PERUANOS" value={tot.det_peruanos} sub={`${pctPeruanos}% del total`} icon={Shield} accent="#2E6B3A" />
        <KpiCard label="EXTRANJEROS" value={tot.det_extranjeros} sub={`${(100 - pctPeruanos).toFixed(1)}% del total`} icon={Users} accent="#E63946" />
        <KpiCard label="BANDAS DESARTICULADAS" value={tot.bandas} sub="Org. criminales" icon={Swords} accent="#C1121F" />
      </div>

      <div className="bg-bg-card border border-border rounded-xl p-4">
        <div className="text-[11px] tracking-wider text-text-muted mb-3">DETENIDOS POR REGIÓN — TOP 20 (PERUANOS vs EXTRANJEROS)</div>
        <div className="h-72"><Bar data={barData} options={{ ...darkBarOpts, scales: { x: { ...darkBarOpts.scales?.x, stacked: true, ticks: { ...darkBarOpts.scales?.x?.ticks, maxRotation: 45 }, grid: { display: false } }, y: { ...darkBarOpts.scales?.y, stacked: true } } }} /></div>
      </div>

      <div className="bg-bg-card border border-border rounded-xl overflow-hidden">
        <div className="p-3 border-b border-border flex items-center justify-between">
          <span className="text-[11px] tracking-wider text-text-muted font-medium">DETALLE POR REGIÓN — DETENIDOS</span>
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
              <SortableHeader label="REGIÓN" sortKey="region" currentSort={sort} onSort={handleSort} align="left" className="text-text-muted" />
              <SortableHeader label="PERUANOS" sortKey="peruanos" currentSort={sort} onSort={handleSort} className="text-text-muted" />
              <SortableHeader label="EXTRANJEROS" sortKey="extranjeros" currentSort={sort} onSort={handleSort} className="text-red-inst" />
              <SortableHeader label="TOTAL" sortKey="total" currentSort={sort} onSort={handleSort} className="text-text-muted" />
              <SortableHeader label="RQ" sortKey="rq" currentSort={sort} onSort={handleSort} className="text-text-muted" />
              <SortableHeader label="MENORES" sortKey="menores" currentSort={sort} onSort={handleSort} className="text-text-muted" />
              <SortableHeader label="BANDAS" sortKey="bandas" currentSort={sort} onSort={handleSort} className="text-text-muted" />
              {showRate && <SortableHeader label="TASA" sortKey="tasa" currentSort={sort} onSort={handleSort} className="text-blue-600" />}
            </tr></thead>
            <tbody>
              {sorted.map((r, i) => {
                const total = r.det_peruanos + r.det_extranjeros
                const pop = densityData[r.region]?.poblacion || 0
                const tasa = pop ? ((total / pop) * 100000).toFixed(1) : '-'
                return (
                  <tr key={i} className="border-b border-border/50 hover:bg-bg-card-hover transition-colors">
                    <td className="px-3 py-2 text-text-muted">{i + 1}</td>
                    <td className="px-3 py-2 text-text-primary font-medium">{r.region.replace('REGPOL - ', '')}</td>
                    <td className="text-right px-3 py-2 text-text-secondary">{fmt(r.det_peruanos)}</td>
                    <td className="text-right px-3 py-2 text-red-inst font-medium">{fmt(r.det_extranjeros)}</td>
                    <td className="text-right px-3 py-2 text-text-primary font-semibold">{fmt(total)}</td>
                    <td className="text-right px-3 py-2 text-text-secondary">{fmt(r.rq)}</td>
                    <td className="text-right px-3 py-2 text-text-secondary">{fmt(r.det_menores)}</td>
                    <td className="text-right px-3 py-2 text-text-secondary">{fmt(r.bandas)}</td>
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

function TabProduccion({ tot, regpol }) {
  const [sort, setSort] = useState({ key: 'armas_fuego', dir: 'desc' })

  const handleSort = (key) => {
    setSort(prev => ({ key, dir: prev.key === key && prev.dir === 'desc' ? 'asc' : 'desc' }))
  }

  const sorted = useMemo(() => {
    const arr = [...regpol]
    arr.sort((a, b) => {
      let va, vb
      if (sort.key === 'armas_fuego') { va = a.armas_fuego; vb = b.armas_fuego }
      else if (sort.key === 'armas_blanca') { va = a.armas_blanca; vb = b.armas_blanca }
      else if (sort.key === 'droga') { va = (a.pbc_kg||0)+(a.cc_kg||0)+(a.marihuana_kg||0); vb = (b.pbc_kg||0)+(b.cc_kg||0)+(b.marihuana_kg||0) }
      else if (sort.key === 'celulares') { va = a.celulares; vb = b.celulares }
      else if (sort.key === 'dinamita') { va = a.dinamita; vb = b.dinamita }
      else if (sort.key === 'municiones') { va = a.municiones; vb = b.municiones }
      else if (sort.key === 'region') { return sort.dir === 'desc' ? b.region.localeCompare(a.region) : a.region.localeCompare(b.region) }
      else { va = 0; vb = 0 }
      return sort.dir === 'desc' ? vb - va : va - vb
    })
    return arr
  }, [regpol, sort])

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
      {/* Droga */}
      <div className="text-[11px] tracking-wider text-text-muted font-medium">DECOMISO DE DROGAS</div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KpiCard label="DROGA TOTAL" value={`${fmt(tot.droga_total_kg)} Kg`} sub="PBC + CC + Marihuana" icon={Package} accent="#C1121F" />
        <KpiCard label="PBC" value={`${fmt(tot.pbc_kg)} Kg`} icon={Package} accent="#E63946" />
        <KpiCard label="CLORHIDRATO DE COCAÍNA" value={`${fmt(tot.cc_kg)} Kg`} icon={Package} accent="#F4B400" />
        <KpiCard label="MARIHUANA" value={`${fmt(tot.marihuana_kg)} Kg`} icon={Package} accent="#2E6B3A" />
      </div>

      {/* Armas e incautaciones */}
      <div className="text-[11px] tracking-wider text-text-muted font-medium mt-2">INCAUTACIONES</div>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <KpiCard label="ARMAS DE FUEGO" value={tot.armas_fuego} sub="Incautación" icon={Swords} accent="#C1121F" />
        <KpiCard label="ARMAS BLANCAS" value={tot.armas_blanca} sub="Incautación" icon={Swords} accent="#E63946" />
        <KpiCard label="DINERO INCAUTADO" value={fmtMoney(tot.dinero_incautado)} icon={Banknote} accent="#2E6B3A" />
        <KpiCard label="CONTRABANDO" value={fmtMoney(tot.contrabando)} icon={Package} accent="#F4B400" />
        <KpiCard label="CELULARES" value={tot.celulares} sub="Incautados" icon={Package} accent="#2563EB" />
        <KpiCard label="MUNICIONES" value={tot.municiones} sub="Incautadas" icon={Swords} accent="#5C6470" />
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        <KpiCard label="DINAMITA" value={fmt(tot.dinamita)} sub="Unidades" icon={Package} accent="#C1121F" />
        <KpiCard label="ORG. CRIMINALES DESART." value={tot.org_criminales} icon={Users} accent="#1B3A2A" />
        <KpiCard label="BANDAS DESARTICULADAS" value={tot.bandas} icon={Users} accent="#E63946" />
      </div>

      {/* Table */}
      <div className="bg-bg-card border border-border rounded-xl overflow-hidden">
        <div className="p-3 border-b border-border text-[11px] tracking-wider text-text-muted font-medium">DETALLE POR REGIÓN — DECOMISO E INCAUTACIÓN</div>
        <div className="overflow-x-auto">
          <table className="w-full text-[11px]">
            <thead><tr className="bg-bg-secondary border-b border-border">
              <th className="text-left px-3 py-2 text-text-muted">#</th>
              <SortableHeader label="REGIÓN" sortKey="region" currentSort={sort} onSort={handleSort} align="left" className="text-text-muted" />
              <SortableHeader label="ARMAS FUEGO" sortKey="armas_fuego" currentSort={sort} onSort={handleSort} className="text-text-muted" />
              <SortableHeader label="ARMAS BLANCA" sortKey="armas_blanca" currentSort={sort} onSort={handleSort} className="text-text-muted" />
              <SortableHeader label="DROGA (Kg)" sortKey="droga" currentSort={sort} onSort={handleSort} className="text-text-muted" />
              <SortableHeader label="CELULARES" sortKey="celulares" currentSort={sort} onSort={handleSort} className="text-text-muted" />
              <SortableHeader label="DINAMITA" sortKey="dinamita" currentSort={sort} onSort={handleSort} className="text-text-muted" />
              <SortableHeader label="MUNICIONES" sortKey="municiones" currentSort={sort} onSort={handleSort} className="text-text-muted" />
            </tr></thead>
            <tbody>
              {sorted.map((r, i) => (
                <tr key={i} className="border-b border-border/50 hover:bg-bg-card-hover transition-colors">
                  <td className="px-3 py-2 text-text-muted">{i + 1}</td>
                  <td className="px-3 py-2 text-text-primary font-medium">{r.region.replace('REGPOL - ', '')}</td>
                  <td className="text-right px-3 py-2 text-text-secondary">{fmt(r.armas_fuego)}</td>
                  <td className="text-right px-3 py-2 text-text-secondary">{fmt(r.armas_blanca)}</td>
                  <td className="text-right px-3 py-2 text-text-secondary">{fmt((r.pbc_kg||0) + (r.cc_kg||0) + (r.marihuana_kg||0))}</td>
                  <td className="text-right px-3 py-2 text-text-secondary">{fmt(r.celulares)}</td>
                  <td className="text-right px-3 py-2 text-text-secondary">{fmt(r.dinamita)}</td>
                  <td className="text-right px-3 py-2 text-text-secondary">{fmt(r.municiones)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </motion.div>
  )
}
