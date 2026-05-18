import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import Login from './pages/Login.jsx'
import Header from './components/Header.jsx'
import Home from './pages/Home.jsx'
import DashboardDAI from './pages/DashboardDAI.jsx'
import DashboardHomicidios from './pages/DashboardHomicidios.jsx'
import DashboardProduccion from './pages/DashboardProduccion.jsx'
import CustomCursor from './components/CustomCursor.jsx'
import './index.css'

const PAGES = { home: 'home', dai: 'dai', homicidios: 'homicidios', produccion: 'produccion' }

const pageVariants = {
  initial: { opacity: 0, y: 15, scale: 0.98 },
  animate: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.4, ease: 'easeOut' } },
  exit: { opacity: 0, y: -15, scale: 0.98, transition: { duration: 0.3, ease: 'easeIn' } }
}

export default function App() {
  const [loggedIn, setLoggedIn] = useState(false)
  const [page, setPage] = useState(PAGES.home)

  if (!loggedIn) return (
    <>
      <CustomCursor />
      <Login onLogin={() => setLoggedIn(true)} />
    </>
  )

  return (
    <div className="min-h-screen bg-bg-primary overflow-hidden">
      <CustomCursor />
      
      {/* Background Animated Blobs */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
        <div className="absolute top-0 -left-4 w-72 h-72 bg-green-op rounded-full mix-blend-multiply filter blur-[100px] opacity-20 animate-blob"></div>
        <div className="absolute top-0 -right-4 w-72 h-72 bg-gold rounded-full mix-blend-multiply filter blur-[100px] opacity-20 animate-blob animation-delay-2000"></div>
        <div className="absolute -bottom-8 left-20 w-72 h-72 bg-red-inst rounded-full mix-blend-multiply filter blur-[100px] opacity-20 animate-blob animation-delay-4000"></div>
      </div>

      <div className="relative z-10">
        <Header page={page} setPage={setPage} PAGES={PAGES} />
        <main>
          <AnimatePresence mode="wait">
            <motion.div
              key={page}
              variants={pageVariants}
              initial="initial"
              animate="animate"
              exit="exit"
            >
              {page === PAGES.home && <Home setPage={setPage} PAGES={PAGES} />}
              {page === PAGES.dai && <DashboardDAI onBack={() => setPage(PAGES.home)} />}
              {page === PAGES.homicidios && <DashboardHomicidios onBack={() => setPage(PAGES.home)} />}
              {page === PAGES.produccion && <DashboardProduccion onBack={() => setPage(PAGES.home)} />}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  )
}
