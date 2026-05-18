import { lazy, Suspense, useMemo } from 'react'
import ErrorBoundary from './ErrorBoundary'

const GlobeWebGL = lazy(() => import('./GlobeWebGL'))

// CSS globe fallback — always renders
function GlobeFallback({ data }) {
  const top5 = useMemo(() => {
    if (!data) return []
    return [...data].sort((a, b) => {
      const ta = (a.hom_act||0)+(a.ext_act||0)+(a.sec_act||0)+(a.rob_act||0)+(a.hur_act||0)+(a.asa_act||0)
      const tb = (b.hom_act||0)+(b.ext_act||0)+(b.sec_act||0)+(b.rob_act||0)+(b.hur_act||0)+(b.asa_act||0)
      return tb - ta
    }).slice(0, 5)
  }, [data])

  const maxVal = top5.length ? (
    (top5[0].hom_act||0)+(top5[0].ext_act||0)+(top5[0].sec_act||0)+(top5[0].rob_act||0)+(top5[0].hur_act||0)+(top5[0].asa_act||0)
  ) : 1

  return (
    <div className="w-full h-full flex flex-col items-center justify-center bg-[#070B0F] p-6">
      {/* Globe visual */}
      <div className="relative w-52 h-52 mb-5 flex-shrink-0">
        <div className="absolute inset-0 rounded-full opacity-40 blur-3xl"
          style={{ background: 'radial-gradient(circle, #1B3A2A 0%, transparent 70%)' }} />
        <div className="absolute inset-4 rounded-full overflow-hidden"
          style={{
            background: 'radial-gradient(circle at 38% 32%, #1F4534 0%, #0d1a10 45%, #070B0F 100%)',
            boxShadow: '0 0 60px rgba(27,58,42,0.5), inset 0 0 60px rgba(0,0,0,0.7)',
          }}>
          {/* Grid lines */}
          <div className="absolute inset-0 opacity-15">
            {[25,50,75].map(p => (
              <div key={`h${p}`} className="absolute w-full border-t border-green-op/40" style={{ top: `${p}%` }} />
            ))}
            {[25,50,75].map(p => (
              <div key={`v${p}`} className="absolute h-full border-l border-green-op/40" style={{ left: `${p}%` }} />
            ))}
          </div>
          {/* Peru hotspot pulse */}
          <div className="absolute" style={{ top:'54%', left:'32%', transform:'translate(-50%,-50%)' }}>
            <div className="w-2.5 h-2.5 rounded-full bg-red-inst animate-ping absolute opacity-60" />
            <div className="w-2.5 h-2.5 rounded-full bg-red-inst relative shadow-[0_0_12px_rgba(193,18,31,0.9)]" />
          </div>
        </div>
        {/* Orbital ring */}
        <div className="absolute inset-0 rounded-full border border-gold/15"
          style={{ animation: 'spin 12s linear infinite', borderStyle: 'dashed' }} />
        <div className="absolute inset-[-6px] rounded-full border border-green-op/10"
          style={{ animation: 'spin 20s linear infinite reverse' }} />
      </div>

      {/* Top 5 */}
      <div className="w-full space-y-2 max-w-xs">
        <div className="text-[9px] tracking-wider text-text-muted text-center mb-3">TOP 5 REGIONES — DAI ACUMULADO</div>
        {top5.map((r, i) => {
          const total = (r.hom_act||0)+(r.ext_act||0)+(r.sec_act||0)+(r.rob_act||0)+(r.hur_act||0)+(r.asa_act||0)
          const pct = (total / maxVal) * 100
          const colors = ['#EF4444','#F97316','#FBBF24','#60A5FA','#34D399']
          return (
            <div key={i} className="flex items-center gap-2">
              <span className="text-[9px] text-text-muted w-4 font-mono">{i+1}</span>
              <span className="text-[10px] text-text-primary w-28 truncate">{r.region.replace('REGPOL - ','')}</span>
              <div className="flex-1 bg-white/5 rounded-full h-1.5 overflow-hidden">
                <div className="h-full rounded-full" style={{ width:`${pct}%`, background: colors[i], boxShadow:`0 0 6px ${colors[i]}80` }} />
              </div>
              <span className="text-[9px] text-text-muted w-14 text-right font-mono">{total.toLocaleString()}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default function Globe3D({ data }) {
  return (
    <div className="w-full h-full">
      <ErrorBoundary fallback={<GlobeFallback data={data} />}>
        <Suspense fallback={<GlobeFallback data={data} />}>
          <GlobeWebGL />
        </Suspense>
      </ErrorBoundary>
    </div>
  )
}
