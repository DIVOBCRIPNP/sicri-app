import { useEffect, useState, useRef, useMemo } from 'react'
import { motion } from 'framer-motion'
import { MapContainer, TileLayer, CircleMarker, Tooltip, Marker, GeoJSON } from 'react-leaflet'
import L from 'leaflet'
import { Crosshair, Shield, AlertTriangle, TrendingDown, Users, Map, BarChart3, ChevronLeft, ChevronRight, Clock, MapPin } from 'lucide-react'
import crimeData from '../data/crimeData.json'
import densityData from '../data/densityData.json'
import comisariasData from '../data/comisarias.json'
import peruDepartamentos from '../data/peru_departamentos.json'
import 'leaflet/dist/leaflet.css'

// Custom icon for comisarías
const comisariaIcon = new L.DivIcon({
  className: 'comisaria-marker',
  html: '<div style="width:8px;height:8px;background:#1B3A2A;border:1.5px solid #fff;border-radius:2px;box-shadow:0 1px 3px rgba(0,0,0,.4);"></div>',
  iconSize: [8, 8],
  iconAnchor: [4, 4],
})

// Region colors for departaments
const REGION_COLORS = {
  'AMAZONAS': '#2E7D32', 'ANCASH': '#1565C0', 'APURIMAC': '#6A1B9A', 'AREQUIPA': '#C62828',
  'AYACUCHO': '#EF6C00', 'CAJAMARCA': '#00838F', 'CALLAO': '#AD1457', 'CUSCO': '#4E342E',
  'FP VRAEM': '#FF6F00', 'HUANCAVELICA': '#283593', 'HUANUCO': '#558B2F', 'ICA': '#00695C',
  'JUNIN': '#7B1FA2', 'LA LIBERTAD': '#D84315', 'LAMBAYEQUE': '#0277BD', 'LIMA CENTRO': '#37474F',
  'LIMA NORTE': '#455A64', 'LIMA SUR': '#546E7A', 'LORETO': '#1B5E20', 'MADRE DE DIOS': '#33691E',
  'MOQUEGUA': '#880E4F', 'PASCO': '#311B92', 'PIURA': '#BF360C', 'PUNO': '#01579B',
  'SAN MARTIN': '#827717', 'TACNA': '#4A148C', 'TUMBES': '#E65100', 'UCAYALI': '#006064',
}

const NOTICIAS = [
  {
    foto: "/img/noticias/captura-muelon-extorsion.png",
    titular: 'Capturan a alias "Muelón" por presunta extorsión a colectiveros',
    fecha: "11/05/2026", ubicacion: "Lima", prioridad: "ALTA", categoria: "Captura",
    descripcion: 'La Policía capturó a Dik Bolky Aguilar Barboza, alias "Muelón", presunto integrante de la banda criminal "Los Miserables del Mal", dedicada a la extorsión de colectiveros.'
  },
  {
    foto: "/img/noticias/chalecos-antibalas-pnp.jpg",
    titular: "PNP refuerza seguridad con más de 4 mil chalecos antibalas",
    fecha: "11/05/2026", ubicacion: "Lima Metropolitana y Callao", prioridad: "MEDIA", categoria: "Operativo",
    descripcion: 'La PNP fortalece la seguridad ciudadana con la adquisición de chalecos antibalas nivel IIIA certificados internacionalmente para Lima Norte, Sur, Centro y Callao.'
  },
  {
    foto: "/img/noticias/captura-los-michis.png",
    titular: 'Desarticulan banda criminal "Los Michis" dedicada a extorsiones',
    fecha: "11/05/2026", ubicacion: "Ancón - Ventanilla", prioridad: "ALTA", categoria: "Operativo",
    descripcion: 'Agentes de la Región Policial Lima Centro y Terna Norte intervinieron a presuntos integrantes de la banda criminal "Los Michis", vinculada a extorsiones y atentados con explosivos.'
  },
]

function AnimatedNumber({ value, duration = 1500 }) {
  const [display, setDisplay] = useState(0)
  const ref = useRef(null)
  useEffect(() => {
    let start = 0; const end = value; const startTime = performance.now()
    const animate = (now) => {
      const progress = Math.min((now - startTime) / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      setDisplay(Math.floor(eased * end))
      if (progress < 1) ref.current = requestAnimationFrame(animate)
    }
    ref.current = requestAnimationFrame(animate)
    return () => cancelAnimationFrame(ref.current)
  }, [value, duration])
  return <span>{display.toLocaleString()}</span>
}

function getYesterday() {
  const d = new Date(); d.setDate(d.getDate() - 1)
  return d.toLocaleDateString('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

// Intensity color scale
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

const fade = { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 }, transition: { duration: .5 } }

export default function Home({ setPage, PAGES }) {
  const [newsIdx, setNewsIdx] = useState(0)
  const [showComisarias, setShowComisarias] = useState(false)
  const [showDepartamentos, setShowDepartamentos] = useState(true)
  const [darkMap, setDarkMap] = useState(false)

  // GeoJSON style per department — color based on crime intensity
  const deptCrimeMap = useMemo(() => {
    const map = {}
    crimeData.regiones.forEach(r => {
      const name = r.region.replace('REGPOL - ', '')
      const total = r.hom_act + r.ext_act + r.sec_act + r.rob_act + r.hur_act + r.asa_act
      map[name] = total
    })
    return map
  }, [])
  const maxDeptCrime = Math.max(...Object.values(deptCrimeMap), 1)

  const deptStyle = (feature) => {
    const name = feature.properties.NOMBDEP
    const color = REGION_COLORS[name] || '#888888'
    const crime = deptCrimeMap[name] || deptCrimeMap['LIMA'] || 0
    const opacity = 0.12 + (crime / maxDeptCrime) * 0.35
    return {
      fillColor: color,
      fillOpacity: opacity,
      color: color,
      weight: 1.5,
      opacity: 0.6,
    }
  }

  const onEachDept = (feature, layer) => {
    const name = feature.properties.NOMBDEP
    const crime = deptCrimeMap[name] || 0
    const pop = densityData[`REGPOL - ${name}`]?.poblacion || densityData['REGPOL - LIMA']?.poblacion || 0
    layer.bindTooltip(
      `<strong>${name}</strong><br/>DAI: ${crime.toLocaleString()}${pop ? `<br/>Pob: ${pop.toLocaleString()}` : ''}`,
      { sticky: true, className: '!text-[11px]' }
    )
  }

  const d = crimeData
  const totHom = d.regiones.reduce((s, r) => s + r.hom_act, 0)
  const totExt = d.regiones.reduce((s, r) => s + r.ext_act, 0)
  const totSec = d.regiones.reduce((s, r) => s + r.sec_act, 0)
  const totRob = d.regiones.reduce((s, r) => s + r.rob_act, 0)
  const totHur = d.regiones.reduce((s, r) => s + r.hur_act, 0)
  const totAsa = d.regiones.reduce((s, r) => s + r.asa_act, 0)
  const totalDAI = totHom + totExt + totSec + totRob + totHur + totAsa
  const srvDia = d.regiones.reduce((s, r) => s + r.ext_srv + r.sec_srv + r.rob_srv + r.hur_srv + r.asa_srv, 0)

  const totHomAnt = d.regiones.reduce((s, r) => s + r.hom_ant, 0)
  const totalDAIAnt = d.regiones.reduce((s, r) => s + r.hom_ant + r.ext_ant + r.sec_ant + r.rob_ant + r.hur_ant + r.asa_ant, 0)

  const pctDAI = totalDAIAnt ? (((totalDAI - totalDAIAnt) / totalDAIAnt) * 100).toFixed(1) : 0
  const pctHom = totHomAnt ? (((totHom - totHomAnt) / totHomAnt) * 100).toFixed(1) : 0

  const getCoords = (region) => {
    if (region === 'FP PUERTO INCA') return null
    if (region === 'FP VRAEM') {
      const c = d.centroids['FP VRAEM']
      return c ? [c.lat, c.lng] : null
    }
    // REGPOL - LIMA → REGPOL LIMA CENTRO
    let key = region.replace('REGPOL - ', 'REGPOL ')
    if (key === 'REGPOL LIMA') key = 'REGPOL LIMA CENTRO'
    const c = d.centroids[key]
    return c ? [c.lat, c.lng] : null
  }

  const maxVal = Math.max(...d.regiones.map(r => r.hom_act + r.ext_act + r.sec_act + r.rob_act + r.hur_act + r.asa_act))

  useEffect(() => {
    const t = setInterval(() => setNewsIdx(i => (i + 1) % NOTICIAS.length), 6000)
    return () => clearInterval(t)
  }, [])

  return (
    <div className="max-w-[1600px] mx-auto px-4 py-6 space-y-6">

      {/* ===== HERO ===== */}
      <motion.section {...fade} className="relative overflow-hidden rounded-2xl border border-border/50 bg-gradient-to-br from-[#0B0F14]/80 via-[#1F4534]/60 to-[#0B0F14]/80 p-8 md:p-12 backdrop-blur-xl shadow-2xl">
        <div className="absolute inset-0 opacity-20 pointer-events-none">
          <div className="absolute top-0 right-0 w-96 h-96 bg-gold rounded-full blur-[120px] animate-blob" />
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-green-op rounded-full blur-[100px] animate-blob animation-delay-2000" />
        </div>
        <div className="relative z-10 flex flex-col md:flex-row items-center gap-8">
          <div className="flex-1 text-center md:text-left">
            <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold text-white leading-tight tracking-tight">
              SISTEMA INTEGRADO<br />DE CRIMINALIDAD
            </h1>
            <p className="text-white/60 mt-3 text-sm md:text-base max-w-lg">
              Monitoreo estratégico de la actividad criminal
            </p>
            <div className="flex flex-wrap gap-3 mt-6 justify-center md:justify-start">
              <div className="text-center px-4">
                <div className="text-2xl font-bold text-white"><AnimatedNumber value={28} duration={800} /></div>
                <div className="text-[10px] text-white/50 tracking-wider">REGIONES</div>
              </div>
              <div className="w-px bg-white/20" />
              <div className="text-center px-4">
                <div className="text-2xl font-bold text-white"><AnimatedNumber value={51} duration={800} /></div>
                <div className="text-[10px] text-white/50 tracking-wider">DISTRITOS</div>
              </div>
              <div className="w-px bg-white/20" />
              <div className="text-center px-4">
                <div className="text-2xl font-bold text-gold"><AnimatedNumber value={6} duration={600} /></div>
                <div className="text-[10px] text-white/50 tracking-wider">DELITOS DE ALTO IMPACTO</div>
              </div>
            </div>
          </div>
          <div className="flex gap-4 items-center">
            <img src="/img/logos/logo-pnp.png" alt="PNP" className="h-24 md:h-32 object-contain drop-shadow-lg" />
            <img src="/img/logos/logo-comoppol.png" alt="COMOPPOL" className="h-20 md:h-28 object-contain drop-shadow-lg" />
          </div>
        </div>
      </motion.section>

      {/* ===== KPIs ===== */}
      <motion.section {...fade} transition={{ delay: .1 }} className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'HOMICIDIOS', value: totHom, pct: pctHom, icon: Crosshair, accent: '#C1121F' },
          { label: 'EXTORSIÓN', value: totExt, pct: null, icon: AlertTriangle, accent: '#E63946' },
          { label: 'SECUESTRO', value: totSec, pct: null, icon: Users, accent: '#F4B400' },
          { label: 'ROBO', value: totRob, pct: null, icon: Shield, accent: '#2563EB' },
          { label: 'HURTO', value: totHur, pct: null, icon: BarChart3, accent: '#5C6470' },
          { label: 'ASALTO Y ROBO DE VEHÍCULO', value: totAsa, pct: null, icon: Map, accent: '#2E6B3A' },
        ].map((k, i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .05 * i }}
            className="bg-bg-card border border-border rounded-xl p-4 hover:shadow-lg hover:-translate-y-1 hover:border-border-light transition-all duration-300 interactive"
            style={{ borderLeftColor: k.accent, borderLeftWidth: 3 }}>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] tracking-wider text-text-muted font-medium">{k.label}</span>
              <k.icon size={14} style={{ color: k.accent }} />
            </div>
            <div className="text-2xl font-bold text-text-primary"><AnimatedNumber value={k.value} /></div>
            {k.pct !== null && (
              <div className={`text-[11px] mt-1 flex items-center gap-1 ${Number(k.pct) < 0 ? 'text-green-op' : 'text-red-inst'}`}>
                <TrendingDown size={12} className={Number(k.pct) < 0 ? '' : 'rotate-180'} />
                {Math.abs(k.pct)}% vs {d.meta.ano_ant}
              </div>
            )}
          </motion.div>
        ))}
      </motion.section>

      {/* ===== TOTAL + SERVICIO DEL DÍA ===== */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <motion.div {...fade} transition={{ delay: .15 }}
          className="bg-bg-card border border-border rounded-xl p-5 flex items-center justify-between" style={{ borderLeftColor: '#C1121F', borderLeftWidth: 4 }}>
          <div>
            <div className="text-[10px] tracking-wider text-text-muted">TOTAL DELITOS DE ALTO IMPACTO {d.meta.ano_act}</div>
            <div className="text-4xl font-bold text-text-primary mt-1"><AnimatedNumber value={totalDAI} /></div>
            <div className="text-[10px] text-text-muted mt-1">Acumulado {d.meta.periodo}</div>
          </div>
          <div className={`text-sm font-medium px-3 py-1 rounded-full ${Number(pctDAI) < 0 ? 'bg-green-op/10 text-green-op' : 'bg-red-inst/10 text-red-inst'}`}>
            {Number(pctDAI) < 0 ? '' : '+'}{pctDAI}%
          </div>
        </motion.div>
        <motion.div {...fade} transition={{ delay: .2 }}
          className="bg-bg-card border border-border rounded-xl p-5 flex items-center justify-between" style={{ borderLeftColor: '#C9A961', borderLeftWidth: 4 }}>
          <div>
            <div className="text-[10px] tracking-wider text-text-muted">SERVICIO DEL DÍA</div>
            <div className="text-4xl font-bold text-text-primary mt-1"><AnimatedNumber value={srvDia} /></div>
            <div className="text-[10px] text-text-muted mt-1">Casos reportados a nivel nacional</div>
          </div>
          <div className="text-[11px] text-text-secondary font-medium px-3 py-1 rounded-full bg-bg-secondary border border-border">
            {getYesterday()}
          </div>
        </motion.div>
      </div>

      {/* ===== CAROUSEL + MAPA ===== */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">

        {/* Carousel */}
        <motion.div {...fade} transition={{ delay: .25 }} className="lg:col-span-2 bg-bg-card border border-border rounded-xl overflow-hidden">
          <div className="p-3 border-b border-border flex items-center justify-between">
            <span className="text-[11px] tracking-wider text-text-muted font-medium">ÚLTIMAS OPERACIONES</span>
            <div className="flex gap-1">
              <button onClick={() => setNewsIdx(i => (i - 1 + NOTICIAS.length) % NOTICIAS.length)}
                className="p-1 rounded hover:bg-bg-secondary text-text-secondary"><ChevronLeft size={16} /></button>
              <button onClick={() => setNewsIdx(i => (i + 1) % NOTICIAS.length)}
                className="p-1 rounded hover:bg-bg-secondary text-text-secondary"><ChevronRight size={16} /></button>
            </div>
          </div>
          <div className="relative">
            <img src={NOTICIAS[newsIdx].foto} alt="" className="w-full h-48 object-cover" />
            <div className="absolute top-2 right-2">
              <span className={`text-[9px] tracking-wider font-bold px-2 py-0.5 rounded ${
                NOTICIAS[newsIdx].prioridad === 'ALTA' ? 'bg-red-inst text-white' : 'bg-yellow-alert text-black'
              }`}>{NOTICIAS[newsIdx].prioridad}</span>
            </div>
            <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/80 to-transparent p-4">
              <span className="text-[9px] tracking-wider text-gold font-medium">{NOTICIAS[newsIdx].categoria.toUpperCase()}</span>
            </div>
          </div>
          <div className="p-4">
            <h3 className="text-sm font-semibold text-text-primary leading-snug">{NOTICIAS[newsIdx].titular}</h3>
            <p className="text-[12px] text-text-secondary mt-2 line-clamp-2">{NOTICIAS[newsIdx].descripcion}</p>
            <div className="flex items-center gap-3 mt-3 text-[10px] text-text-muted">
              <span className="flex items-center gap-1"><Clock size={10} />{NOTICIAS[newsIdx].fecha}</span>
              <span className="flex items-center gap-1"><MapPin size={10} />{NOTICIAS[newsIdx].ubicacion}</span>
            </div>
          </div>
          <div className="flex justify-center gap-1.5 pb-3">
            {NOTICIAS.map((_, i) => (
              <button key={i} onClick={() => setNewsIdx(i)}
                className={`w-1.5 h-1.5 rounded-full transition-all ${i === newsIdx ? 'bg-green-header w-4' : 'bg-border'}`} />
            ))}
          </div>
        </motion.div>

        {/* Mini Map — LIGHT */}
        <motion.div {...fade} transition={{ delay: .3 }} className="lg:col-span-3 bg-bg-card border border-border rounded-xl overflow-hidden">
          <div className="p-3 border-b border-white/10 flex items-center justify-between">
            <div>
              <span className="text-[11px] tracking-wider text-text-muted font-medium">PANORAMA NACIONAL DE CRIMINALIDAD</span>
              <div className="text-[9px] text-text-muted mt-0.5">Distribución geográfica de delitos de alto impacto por región policial</div>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => setDarkMap(!darkMap)}
                className={`text-[9px] px-3 py-1 rounded-full font-bold tracking-wider transition-all interactive ${
                  darkMap ? 'bg-red-inst text-white shadow-[0_0_12px_rgba(193,18,31,0.6)]' : 'bg-bg-secondary border border-border text-text-secondary hover:text-text-primary'
                }`}>
                {darkMap ? '🔴 MODO CALOR' : 'MODO CALOR'}
              </button>
              <button onClick={() => setShowDepartamentos(!showDepartamentos)}
                className={`text-[9px] px-2 py-1 rounded font-medium tracking-wider transition-all ${
                  showDepartamentos ? 'bg-green-header text-white' : 'bg-bg-secondary border border-border text-text-secondary hover:text-text-primary'
                }`}>
                {showDepartamentos ? '■ DEPTOS' : '□ DEPTOS'}
              </button>
              <button onClick={() => setShowComisarias(!showComisarias)}
                className={`text-[9px] px-2 py-1 rounded font-medium tracking-wider transition-all ${
                  showComisarias ? 'bg-green-header text-white' : 'bg-bg-secondary border border-border text-text-secondary hover:text-text-primary'
                }`}>
                {showComisarias ? '■ COMISARÍAS' : '□ COMISARÍAS'}
              </button>
            </div>
          </div>
          <div className="h-[420px] relative" style={darkMap ? { filter: 'saturate(1.2)' } : {}}>
            <MapContainer center={[-9.19, -75.01]} zoom={5} style={{ height: '100%', width: '100%' }}
              zoomControl={true} attributionControl={false}>
              <TileLayer url={
                darkMap
                  ? 'https://{s}.basemaps.cartocdn.com/dark_nolabels/{z}/{x}/{y}{r}.png'
                  : 'https://{s}.basemaps.cartocdn.com/light_nolabels/{z}/{x}/{y}{r}.png'
              } />
              {showDepartamentos && (
                <GeoJSON data={peruDepartamentos} style={(f) => ({
                  ...deptStyle(f),
                  fillOpacity: darkMap ? 0.12 : 0.08,
                  color: darkMap ? '#2E6B3A' : (deptStyle(f).color),
                  opacity: darkMap ? 0.5 : 0.4,
                })} onEachFeature={onEachDept} />
              )}
              {d.regiones.map((r, i) => {
                const coords = getCoords(r.region)
                if (!coords) return null
                const total = r.hom_act + r.ext_act + r.sec_act + r.rob_act + r.hur_act + r.asa_act
                const radius = 5 + (total / maxVal) * 30
                const colors = getIntensityColor(total, maxVal)
                const regKey = r.region.replace('REGPOL - ', '')
                // In heat mode: more vivid neon colors
                const neonFill = total / maxVal > 0.7 ? '#FF0000'
                  : total / maxVal > 0.4 ? '#FF4500'
                  : total / maxVal > 0.2 ? '#FFA500'
                  : '#FFD700'
                return (
                  <CircleMarker key={i} center={coords} radius={radius}
                    pathOptions={darkMap
                      ? { color: neonFill, fillColor: neonFill, fillOpacity: .7, weight: 2 }
                      : { color: '#fff', fillColor: colors.fill, fillOpacity: .65, weight: 1.5 }
                    }>
                    <Tooltip direction="top">
                      <strong>{regKey}</strong><br />
                      Total DAI: {total.toLocaleString()}<br />
                      <span style={{fontSize:'10px',color:'#666'}}>Hom: {r.hom_act} · Ext: {r.ext_act} · Sec: {r.sec_act}</span><br />
                      <span style={{fontSize:'10px',color:'#666'}}>Rob: {r.rob_act} · Hur: {r.hur_act} · Asa: {r.asa_act}</span>
                    </Tooltip>
                  </CircleMarker>
                )
              })}
              {showComisarias && comisariasData.map((c, i) => (
                <Marker key={`com-${i}`} position={[c.lat, c.lng]} icon={comisariaIcon}>
                  <Tooltip direction="top">
                    <strong>{c.nombre}</strong><br />
                    <span style={{fontSize:'10px'}}>{c.region} · {c.divpol}</span>
                  </Tooltip>
                </Marker>
              ))}
            </MapContainer>
            <MapLegend maxVal={maxVal} />
            {/* Map controls legend */}
            <div className="absolute top-3 right-3 z-[1000] bg-white/95 border border-border rounded-lg p-2 shadow-md space-y-1">
              <div className="text-[9px] font-medium text-text-muted tracking-wider mb-1">CAPAS</div>
              {showComisarias && (
                <div className="flex items-center gap-1.5">
                  <div style={{width:7,height:7,background:'#1B3A2A',borderRadius:2,border:'1px solid #fff'}} />
                  <span className="text-[9px] text-text-secondary">{comisariasData.length} Comisarías</span>
                </div>
              )}
              {showDepartamentos && (
                <div className="flex items-center gap-1.5">
                  <div style={{width:7,height:7,background:'#2E7D32',opacity:0.4,borderRadius:1,border:'1px solid #2E7D32'}} />
                  <span className="text-[9px] text-text-secondary">25 Departamentos</span>
                </div>
              )}
              <div className="flex items-center gap-1.5">
                <div style={{width:7,height:7,background:'#C1121F',borderRadius:'50%',opacity:0.6}} />
                <span className="text-[9px] text-text-secondary">Incidencia DAI</span>
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* ===== MODULE CARDS ===== */}
      <motion.section {...fade} transition={{ delay: .35 }}>
        <div className="text-[11px] tracking-wider text-text-muted font-medium mb-3">MÓDULOS DEL SISTEMA</div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {[
            {
              title: 'Delitos de Alto Impacto',
              desc: 'Consolidado nacional, mapa por regiones y análisis Lima+Callao — 6 delitos DAI',
              icon: BarChart3, accent: '#C1121F',
              stats: `${totalDAI.toLocaleString()} casos acumulados`,
              action: () => setPage(PAGES.dai)
            },
            {
              title: 'Homicidios',
              desc: 'Análisis especializado de homicidios por región policial — serie histórica 2023-2026',
              icon: Crosshair, accent: '#E63946',
              stats: `${totHom.toLocaleString()} víctimas ${d.meta.ano_act}`,
              action: () => setPage(PAGES.homicidios)
            },
            {
              title: 'Producción Policial',
              desc: 'Operativos, detenidos, incautaciones, bandas desarticuladas y decomisos',
              icon: Shield, accent: '#2E6B3A',
              stats: 'Operativos, detenidos y decomisos',
              action: () => setPage(PAGES.produccion)
            },
          ].map((m, i) => (
            <motion.button key={i} whileHover={m.action ? { scale: 1.01 } : {}} whileTap={m.action ? { scale: .99 } : {}}
              onClick={m.action}
              disabled={!m.action}
              className={`text-left bg-bg-card border border-border rounded-xl p-5 transition-all duration-300
                ${m.action ? 'hover:shadow-md hover:border-border-light cursor-pointer' : 'opacity-50 cursor-not-allowed'}`}
              style={{ borderLeftColor: m.accent, borderLeftWidth: 3 }}>
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2 rounded-lg" style={{ backgroundColor: m.accent + '12', border: `1px solid ${m.accent}30` }}>
                  <m.icon size={18} style={{ color: m.accent }} />
                </div>
                <h3 className="text-sm font-semibold text-text-primary">{m.title}</h3>
              </div>
              <p className="text-[12px] text-text-secondary leading-relaxed">{m.desc}</p>
              <div className="mt-3 text-[10px] tracking-wider text-text-muted font-medium">{m.stats}</div>
            </motion.button>
          ))}
        </div>
      </motion.section>

      {/* ===== FOOTER ===== */}
      <footer className="border-t border-border pt-4 pb-6 text-center">
        <div className="flex items-center justify-center gap-2 mb-2">
          <img src="/img/logos/logo-divobcri.png" alt="" className="h-5 opacity-60" />
          <span className="text-[10px] tracking-wider text-text-muted">DIVISIÓN DEL OBSERVATORIO DEL CRIMEN — COMOPPOL PNP</span>
        </div>
        <div className="text-[9px] text-text-muted">
          Fuente: DIVEST/DIVCOP — Elaboración: DIVOBCRI · Datos al {d.meta.fecha}
        </div>
      </footer>
    </div>
  )
}
