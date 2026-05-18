import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Radio, Clock, Moon, Sun } from 'lucide-react'
import { useTheme } from '../context/ThemeContext'

export default function Header({ page, setPage, PAGES }) {
  const [time, setTime] = useState(new Date())
  const { isDark, toggle } = useTheme()
  useEffect(() => { const t = setInterval(() => setTime(new Date()), 1000); return () => clearInterval(t) }, [])

  const fmt = (d) => d.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })
  const fmtDate = (d) => d.toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase()

  return (
    <header className="sticky top-0 z-50 bg-green-header text-white shadow-lg">
      <div className="max-w-[1600px] mx-auto px-4 h-14 flex items-center justify-between">
        {/* Left: DIVOBCRI Logo + Name */}
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => setPage(PAGES.home)}>
          <img src="/img/logos/logo-divobcri.png" alt="DIVOBCRI" className="h-9 w-9 object-contain" />
          <div className="hidden sm:block">
            <div className="text-[10px] tracking-[.2em] text-white/70 font-medium">DIVISIÓN DEL OBSERVATORIO DEL CRIMEN</div>
            <div className="text-sm font-semibold text-white tracking-wide leading-tight">Sistema Integrado de Criminalidad</div>
          </div>
        </div>

        {/* Center: Nav */}
        <nav className="hidden md:flex items-center gap-1">
          {[
            { key: PAGES.home, label: 'CENTRO DE OPERACIONES' },
            { key: PAGES.dai, label: 'DELITOS DE ALTO IMPACTO' },
            { key: PAGES.homicidios, label: 'HOMICIDIOS' },
            { key: PAGES.produccion, label: 'PRODUCCIÓN POLICIAL' },
          ].map(n => (
            <button key={n.key} onClick={() => setPage(n.key)}
              className={`relative px-3 py-1.5 text-[11px] tracking-wider font-medium rounded transition-all duration-200 interactive ${
                page === n.key
                  ? 'bg-white/15 text-gold border border-gold/40'
                  : 'text-white/70 hover:text-white hover:bg-white/10'
              }`}>
              {n.label}
              {page === n.key && (
                <motion.div layoutId="nav-indicator"
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-gold rounded-full"
                  transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                />
              )}
            </button>
          ))}
        </nav>

        {/* Right: Status + Theme Toggle */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-green-400 text-[11px] font-medium">
            <Radio size={12} className="animate-pulse-live" />
            <span>ACTIVO</span>
          </div>
          <div className="hidden sm:flex items-center gap-1.5 text-white/60 text-[11px] font-mono">
            <Clock size={12} />
            <span>{fmt(time)}</span>
          </div>
          <div className="hidden lg:block text-[10px] text-white/50">{fmtDate(time)}</div>

          {/* Dark/Light toggle */}
          <motion.button
            onClick={toggle}
            whileTap={{ scale: 0.9 }}
            className="relative w-14 h-7 rounded-full flex items-center px-1 interactive transition-colors duration-300"
            style={{ background: isDark ? 'rgba(201,169,97,0.25)' : 'rgba(255,255,255,0.15)', border: '1px solid rgba(255,255,255,0.2)' }}
            title={isDark ? 'Cambiar a Modo Día' : 'Cambiar a Modo Noche'}
          >
            <motion.div
              className="w-5 h-5 rounded-full flex items-center justify-center"
              style={{ background: isDark ? '#C9A961' : 'white' }}
              animate={{ x: isDark ? 26 : 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 25 }}
            >
              <AnimatePresence mode="wait">
                {isDark
                  ? <motion.div key="moon" initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }} transition={{ duration: 0.2 }}><Moon size={11} className="text-green-header" /></motion.div>
                  : <motion.div key="sun" initial={{ rotate: 90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: -90, opacity: 0 }} transition={{ duration: 0.2 }}><Sun size={11} className="text-gold" /></motion.div>
                }
              </AnimatePresence>
            </motion.div>
          </motion.button>
        </div>
      </div>

      {/* Mobile nav */}
      <div className="md:hidden flex border-t border-white/10">
        {[
          { key: PAGES.home, label: 'INICIO' },
          { key: PAGES.dai, label: 'DAI' },
          { key: PAGES.homicidios, label: 'HOMIC.' },
          { key: PAGES.produccion, label: 'PROD.' },
        ].map(n => (
          <button key={n.key} onClick={() => setPage(n.key)}
            className={`flex-1 py-2 text-[10px] tracking-wider font-medium transition-all ${
              page === n.key ? 'text-gold border-b-2 border-gold bg-white/5' : 'text-white/60'
            }`}>
            {n.label}
          </button>
        ))}
      </div>
    </header>
  )
}
