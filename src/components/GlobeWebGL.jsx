// CSS-only animated globe with Peru highlighted — works in ALL browsers/environments
// No WebGL / Three.js dependency
import { useMemo } from 'react'

const GLOBE_STYLE = `
@keyframes globe-spin { from { transform: rotateY(0deg); } to { transform: rotateY(360deg); } }
@keyframes orbit-1 { from { transform: rotate(0deg) translateX(130px) rotate(0deg); } to { transform: rotate(360deg) translateX(130px) rotate(-360deg); } }
@keyframes orbit-2 { from { transform: rotate(0deg) translateX(160px) rotate(0deg); } to { transform: rotate(360deg) translateX(160px) rotate(-360deg); } }
@keyframes pulse-dot { 0%,100%{transform:scale(1);opacity:1} 50%{transform:scale(2.5);opacity:0.3} }
@keyframes ping-ring { 0%{transform:scale(1);opacity:0.8} 100%{transform:scale(3.5);opacity:0} }
@keyframes data-rise { 0%{transform:scaleY(0);opacity:0} 100%{transform:scaleY(1);opacity:1} }
`

// Peru city hotspots with positions (% of globe face)
const PERU_CITIES = [
  { name: 'LIMA',       x: 30, y: 55, intensity: 1.0,  color: '#EF4444' },
  { name: 'TRUJILLO',   x: 25, y: 42, intensity: 0.65, color: '#F97316' },
  { name: 'AREQUIPA',   x: 33, y: 68, intensity: 0.5,  color: '#F97316' },
  { name: 'PIURA',      x: 20, y: 33, intensity: 0.45, color: '#FBBF24' },
  { name: 'CUSCO',      x: 40, y: 63, intensity: 0.35, color: '#FBBF24' },
]

function GlobeFace() {
  return (
    <div className="relative w-full h-full rounded-full overflow-hidden"
      style={{
        background: 'radial-gradient(circle at 38% 35%, #1F4534 0%, #0d1f14 50%, #070B0F 100%)',
        boxShadow: 'inset -30px -20px 60px rgba(0,0,0,0.8), inset 15px 10px 40px rgba(27,58,42,0.3)',
      }}>

      {/* Grid lines — latitude */}
      <svg className="absolute inset-0 w-full h-full opacity-[0.12]" viewBox="0 0 200 200">
        {[30, 50, 70, 90, 110, 130, 150, 170].map(y => (
          <line key={y} x1="0" y1={y} x2="200" y2={y} stroke="#2E6B3A" strokeWidth="0.8" />
        ))}
        {[25, 50, 75, 100, 125, 150, 175].map(x => (
          <line key={x} x1={x} y1="0" x2={x} y2="200" stroke="#2E6B3A" strokeWidth="0.8" />
        ))}
        {/* Equator - slightly brighter */}
        <line x1="0" y1="100" x2="200" y2="100" stroke="#2E6B3A" strokeWidth="1.5" opacity="0.3" />
      </svg>

      {/* Peru outline (simplified polygon) */}
      <svg className="absolute inset-0 w-full h-full" viewBox="0 0 200 200">
        <polygon
          points="38,80 32,90 28,105 26,120 30,135 35,148 42,155 50,152 56,145 60,135 62,120 58,105 50,95 44,85"
          fill="rgba(46,107,58,0.35)"
          stroke="#2E6B3A"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </svg>

      {/* City hotspots */}
      {PERU_CITIES.map((city) => (
        <div key={city.name} className="absolute" style={{ left: `${city.x}%`, top: `${city.y}%` }}>
          {/* Ping ring */}
          <div className="absolute rounded-full"
            style={{
              width: `${8 + city.intensity * 8}px`,
              height: `${8 + city.intensity * 8}px`,
              transform: 'translate(-50%, -50%)',
              background: city.color,
              opacity: 0.15,
              animation: `ping-ring ${1.5 + city.intensity}s ease-out infinite`,
            }} />
          {/* Core dot */}
          <div className="absolute rounded-full"
            style={{
              width: `${3 + city.intensity * 4}px`,
              height: `${3 + city.intensity * 4}px`,
              transform: 'translate(-50%, -50%)',
              background: city.color,
              boxShadow: `0 0 ${8 + city.intensity * 10}px ${city.color}`,
              animation: `pulse-dot ${1.2 + city.intensity * 0.8}s ease-in-out infinite`,
            }} />
          {/* Label for Lima */}
          {city.intensity > 0.9 && (
            <div className="absolute text-[7px] font-bold tracking-widest text-white/90 whitespace-nowrap"
              style={{ left: '8px', top: '-4px', textShadow: '0 0 4px rgba(0,0,0,0.8)' }}>
              LIMA
            </div>
          )}
        </div>
      ))}

      {/* Specular highlight */}
      <div className="absolute inset-0 rounded-full"
        style={{ background: 'radial-gradient(circle at 30% 25%, rgba(255,255,255,0.08) 0%, transparent 50%)' }} />
    </div>
  )
}

export default function GlobeWebGL({ data }) {
  const top5 = useMemo(() => {
    if (!data) return []
    return [...data].sort((a, b) => {
      const ta = (a.hom_act||0)+(a.ext_act||0)+(a.sec_act||0)+(a.rob_act||0)+(a.hur_act||0)+(a.asa_act||0)
      const tb = (b.hom_act||0)+(b.ext_act||0)+(b.sec_act||0)+(b.rob_act||0)+(b.hur_act||0)+(b.asa_act||0)
      return tb - ta
    }).slice(0, 5)
  }, [data])

  const maxVal = top5[0]
    ? (top5[0].hom_act||0)+(top5[0].ext_act||0)+(top5[0].sec_act||0)+(top5[0].rob_act||0)+(top5[0].hur_act||0)+(top5[0].asa_act||0)
    : 1

  return (
    <div className="w-full h-full flex flex-col lg:flex-row items-center justify-center gap-6 p-6 bg-[#070B0F]">
      <style>{GLOBE_STYLE}</style>

      {/* Globe */}
      <div className="relative flex-shrink-0" style={{ width: 220, height: 220 }}>
        {/* Outer glow */}
        <div className="absolute inset-[-20px] rounded-full opacity-25 blur-2xl"
          style={{ background: 'radial-gradient(circle, #1B3A2A 0%, transparent 70%)' }} />

        {/* Globe body */}
        <div className="absolute inset-0 rounded-full" style={{ animation: 'globe-spin 20s linear infinite', transformStyle: 'preserve-3d' }}>
          <GlobeFace />
        </div>

        {/* Static ring 1 */}
        <div className="absolute inset-[-12px] rounded-full"
          style={{ border: '1px dashed rgba(201,169,97,0.2)', animation: 'orbit-1 12s linear infinite reverse' }}>
          <div className="absolute w-2 h-2 rounded-full bg-gold shadow-[0_0_8px_#C9A961]"
            style={{ top: '-4px', left: 'calc(50% - 4px)' }} />
        </div>

        {/* Static ring 2 */}
        <div className="absolute inset-[-28px] rounded-full"
          style={{ border: '1px dashed rgba(46,107,58,0.15)', animation: 'orbit-2 18s linear infinite' }}>
          <div className="absolute w-1.5 h-1.5 rounded-full bg-green-op"
            style={{ top: '-3px', left: 'calc(50% - 3px)' }} />
        </div>

        {/* PERU label */}
        <div className="absolute bottom-[-28px] left-0 right-0 text-center text-[9px] tracking-[0.2em] font-bold text-gold">
          PERÚ — FOCO CENTRAL
        </div>
      </div>

      {/* Top 5 sidebar */}
      <div className="flex-1 w-full max-w-xs space-y-2.5">
        <div className="text-[9px] tracking-[0.2em] text-text-muted mb-4 text-center lg:text-left">
          TOP 5 REGIONES · DAI ACUMULADO
        </div>
        {top5.map((r, i) => {
          const total = (r.hom_act||0)+(r.ext_act||0)+(r.sec_act||0)+(r.rob_act||0)+(r.hur_act||0)+(r.asa_act||0)
          const pct = (total / maxVal) * 100
          const colors = ['#EF4444','#F97316','#FBBF24','#60A5FA','#34D399']
          return (
            <div key={i} className="group flex items-center gap-3 p-2 rounded-lg hover:bg-white/5 transition-colors">
              <div className="w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-bold flex-shrink-0"
                style={{ background: `${colors[i]}22`, color: colors[i], border: `1px solid ${colors[i]}44` }}>
                {i+1}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-[10px] text-text-primary font-medium truncate">
                  {r.region.replace('REGPOL - ','')}
                </div>
                <div className="h-1 bg-white/5 rounded-full mt-1 overflow-hidden">
                  <div className="h-full rounded-full"
                    style={{
                      width: `${pct}%`,
                      background: colors[i],
                      boxShadow: `0 0 6px ${colors[i]}80`,
                      animation: `data-rise 0.8s ${i * 0.1}s ease-out both`,
                      transformOrigin: 'left',
                    }} />
                </div>
              </div>
              <div className="text-[9px] font-mono text-text-muted flex-shrink-0">{total.toLocaleString()}</div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
