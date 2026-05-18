import { useRef, useMemo, Suspense } from 'react'
import ErrorBoundary from './ErrorBoundary'

// CSS-only particle fallback (always works)
function CSSParticles() {
  const particles = useMemo(() =>
    Array.from({ length: 60 }, (_, i) => ({
      id: i,
      size: Math.random() * 3 + 1,
      x: Math.random() * 100,
      y: Math.random() * 100,
      delay: Math.random() * 8,
      duration: Math.random() * 10 + 8,
      opacity: Math.random() * 0.4 + 0.1,
    })), []
  )

  return (
    <div className="absolute inset-0 overflow-hidden">
      {particles.map(p => (
        <div
          key={p.id}
          className="absolute rounded-full bg-gold animate-pulse"
          style={{
            width: `${p.size}px`,
            height: `${p.size}px`,
            left: `${p.x}%`,
            top: `${p.y}%`,
            opacity: p.opacity,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.duration}s`,
          }}
        />
      ))}
    </div>
  )
}

// WebGL Canvas (may fail — wrapped in ErrorBoundary)
function ThreeCanvas() {
  // Dynamically import to avoid breaking builds
  const { Canvas, useFrame } = require('@react-three/fiber')
  const { Points, PointMaterial } = require('@react-three/drei')
  const THREE = require('three')

  function Cloud() {
    const ref = useRef()
    const sphere = useMemo(() => {
      const temp = new Float32Array(2000)
      for (let i = 0; i < 2000; i += 3) {
        const radius = 2.5
        const theta = Math.random() * 2 * Math.PI
        const phi = Math.acos(2 * Math.random() - 1)
        const r = Math.cbrt(Math.random()) * radius
        temp[i] = r * Math.sin(phi) * Math.cos(theta)
        temp[i + 1] = r * Math.sin(phi) * Math.sin(theta)
        temp[i + 2] = r * Math.cos(phi)
      }
      return temp
    }, [])

    useFrame((state, delta) => {
      ref.current.rotation.x -= delta / 12
      ref.current.rotation.y -= delta / 18
    })

    return (
      <group rotation={[0, 0, Math.PI / 4]}>
        <Points ref={ref} positions={sphere} stride={3} frustumCulled={false}>
          <PointMaterial transparent color="#C9A961" size={0.015} sizeAttenuation depthWrite={false} />
        </Points>
      </group>
    )
  }

  return (
    <Canvas camera={{ position: [0, 0, 3] }}>
      <Cloud />
    </Canvas>
  )
}

export default function Background3D() {
  return (
    <div className="absolute inset-0 z-0 overflow-hidden" style={{ background: 'linear-gradient(135deg, #0B1A12 0%, #1B3A2A 50%, #0B0F14 100%)' }}>
      {/* CSS particles — always visible */}
      <CSSParticles />

      {/* Radial glow effects */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full opacity-20 blur-[120px]" style={{ background: '#1B3A2A' }} />
      <div className="absolute bottom-1/4 right-1/4 w-64 h-64 rounded-full opacity-20 blur-[100px]" style={{ background: '#C9A961' }} />
      <div className="absolute top-3/4 left-1/2 w-72 h-72 rounded-full opacity-10 blur-[100px]" style={{ background: '#C1121F' }} />
    </div>
  )
}
