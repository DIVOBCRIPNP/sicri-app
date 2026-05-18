import { useState } from 'react'
import { motion } from 'framer-motion'
import { Eye, EyeOff } from 'lucide-react'
import Background3D from '../components/Background3D'
import MagneticButton from '../components/MagneticButton'

export default function Login({ onLogin }) {
  const [cip, setCip] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!cip || !password) {
      setError('Ingrese sus credenciales')
      return
    }
    onLogin()
  }

  return (
    <div className="relative min-h-screen flex items-center justify-center p-4 overflow-hidden">
      <Background3D />
      
      <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .6, delay: 0.2 }}
        className="relative z-20 w-full max-w-md">

        {/* Logo PNP */}
        <div className="text-center mb-8">
          <img src="/img/logos/logo-pnp.png" alt="PNP" className="h-28 mx-auto drop-shadow-2xl mb-4" />
          <div className="text-[10px] tracking-[.3em] text-white/40 font-medium">POLICÍA NACIONAL DEL PERÚ</div>
        </div>

        {/* Card */}
        <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl p-8 shadow-2xl">
          <div className="text-center mb-6">
            <div className="inline-flex items-center gap-2 mb-2">
              <img src="/img/logos/logo-divobcri.png" alt="DIVOBCRI" className="h-7" />
            </div>
            <h1 className="text-xl font-bold text-white tracking-wide">SISTEMA INTEGRADO DE CRIMINALIDAD</h1>
            <p className="text-white/50 text-[11px] mt-1 tracking-wider">DIVISIÓN DEL OBSERVATORIO DEL CRIMEN — COMOPPOL PNP</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-[10px] tracking-wider text-white/60 font-medium block mb-1.5">NUMERO DE CIP</label>
              <input type="text" value={cip} onChange={e => { setCip(e.target.value); setError('') }}
                placeholder="Ingrese su CIP"
                className="w-full px-4 py-3 bg-white/5 border border-white/15 rounded-lg text-white placeholder-white/30 text-sm
                  focus:outline-none focus:border-gold/50 focus:ring-1 focus:ring-gold/30 transition-all" />
            </div>

            <div>
              <label className="text-[10px] tracking-wider text-white/60 font-medium block mb-1.5">CONTRASEÑA</label>
              <div className="relative">
                <input type={showPass ? 'text' : 'password'} value={password} onChange={e => { setPassword(e.target.value); setError('') }}
                  placeholder="Ingrese su contraseña"
                  className="w-full px-4 py-3 bg-white/5 border border-white/15 rounded-lg text-white placeholder-white/30 text-sm
                    focus:outline-none focus:border-gold/50 focus:ring-1 focus:ring-gold/30 transition-all pr-10" />
                <button type="button" onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/70 transition-colors">
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {error && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                className="text-red-400 text-[11px] text-center bg-red-400/10 rounded-lg py-2">{error}</motion.div>
            )}

            <MagneticButton type="submit"
              className="w-full py-3 bg-gold hover:bg-gold/90 text-green-header font-semibold text-sm tracking-wider rounded-lg transition-all
                shadow-lg shadow-gold/20 hover:shadow-gold/30 active:scale-[.98]">
              INGRESAR AL SISTEMA
            </MagneticButton>
          </form>

          <div className="mt-6 text-center">
            <p className="text-white/30 text-[9px] tracking-wider">ACCESO RESTRINGIDO — PERSONAL AUTORIZADO PNP</p>
          </div>
        </div>

        <div className="text-center mt-6 flex items-center justify-center gap-3">
          <img src="/img/logos/logo-comoppol.png" alt="COMOPPOL" className="h-8 opacity-40" />
          <div className="text-[9px] text-white/30 tracking-wider">COMOPPOL PNP · DIVOBCRI</div>
        </div>
      </motion.div>
    </div>
  )
}
