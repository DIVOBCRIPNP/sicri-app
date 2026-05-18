import { useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Sphere, OrbitControls, Html } from '@react-three/drei'
import * as THREE from 'three'

// Peru is approximately at lat: -9.19, lon: -75.01
// Convert to 3D sphere coordinates (radius=2)
function latLonToXYZ(lat, lon, r = 2.05) {
  const phi = (90 - lat) * (Math.PI / 180)
  const theta = (lon + 180) * (Math.PI / 180)
  return [
    -(r * Math.sin(phi) * Math.cos(theta)),
    r * Math.cos(phi),
    r * Math.sin(phi) * Math.sin(theta),
  ]
}

// Key cities / hotspots in Peru
const PERU_POINTS = [
  { name: 'LIMA', lat: -12.05, lon: -77.04, intensity: 1.0 },
  { name: 'AREQUIPA', lat: -16.4, lon: -71.53, intensity: 0.5 },
  { name: 'TRUJILLO', lat: -8.11, lon: -79.03, intensity: 0.65 },
  { name: 'PIURA', lat: -5.2, lon: -80.62, intensity: 0.45 },
  { name: 'CUSCO', lat: -13.53, lon: -71.97, intensity: 0.3 },
]

function PulsingDot({ position, color, size = 0.04 }) {
  const ref = useRef()
  useFrame(({ clock }) => {
    if (ref.current) {
      ref.current.scale.setScalar(1 + Math.sin(clock.elapsedTime * 3) * 0.4)
    }
  })
  return (
    <mesh position={position}>
      {/* Outer pulsing ring */}
      <mesh ref={ref}>
        <sphereGeometry args={[size * 2.5, 8, 8]} />
        <meshBasicMaterial color={color} transparent opacity={0.25} />
      </mesh>
      {/* Core dot */}
      <sphereGeometry args={[size, 8, 8]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={2} />
    </mesh>
  )
}

function GlobeMesh() {
  const ref = useRef()

  useFrame((_, delta) => {
    if (ref.current) {
      ref.current.rotation.y += delta * 0.2
    }
  })

  return (
    <group ref={ref}>
      {/* Main globe */}
      <Sphere args={[2, 64, 64]}>
        <meshStandardMaterial
          color="#0a1f14"
          metalness={0.85}
          roughness={0.15}
          emissive="#0d2a18"
          emissiveIntensity={0.2}
        />
      </Sphere>

      {/* Atmospheric glow layers */}
      <Sphere args={[2.1, 32, 32]}>
        <meshBasicMaterial color="#1B3A2A" transparent opacity={0.06} side={THREE.BackSide} />
      </Sphere>
      <Sphere args={[2.2, 32, 32]}>
        <meshBasicMaterial color="#0B3A2A" transparent opacity={0.04} side={THREE.BackSide} />
      </Sphere>

      {/* Peru city hotspots */}
      {PERU_POINTS.map((p) => {
        const [x, y, z] = latLonToXYZ(p.lat, p.lon)
        const color = p.intensity > 0.8 ? '#EF4444' : p.intensity > 0.5 ? '#F97316' : '#FBBF24'
        return (
          <PulsingDot key={p.name} position={[x, y, z]} color={color} size={0.035 + p.intensity * 0.025} />
        )
      })}

      {/* Peru outline approximation — a cluster of green dots marking the country */}
      {[
        [-9, -74.5], [-10, -75.5], [-11, -76.5], [-12, -77],
        [-13, -76], [-14, -75], [-15, -74], [-16, -73],
        [-8, -74], [-7, -76], [-6, -77], [-5, -78], [-4, -77],
        [-3, -76], [-12, -72], [-13, -70], [-14, -69], [-15, -70],
        [-16, -71], [-17, -72],
      ].map(([lat, lon], i) => {
        const [x, y, z] = latLonToXYZ(lat, lon, 2.02)
        return (
          <mesh key={i} position={[x, y, z]}>
            <sphereGeometry args={[0.018, 6, 6]} />
            <meshBasicMaterial color="#2E6B3A" transparent opacity={0.7} />
          </mesh>
        )
      })}
    </group>
  )
}

export default function GlobeWebGL() {
  return (
    <Canvas camera={{ position: [0, 0, 5.5], fov: 42 }}>
      <ambientLight intensity={0.25} />
      <directionalLight position={[5, 8, 5]} intensity={0.9} color="#ffffff" />
      <pointLight position={[-8, -6, -4]} color="#EF4444" intensity={5} />
      <pointLight position={[6, 4, 4]} color="#1B3A2A" intensity={8} />
      <pointLight position={[0, -5, 3]} color="#C9A961" intensity={2.5} />
      <OrbitControls
        enableZoom={false}
        autoRotate
        autoRotateSpeed={0.5}
        enablePan={false}
        minPolarAngle={Math.PI * 0.3}
        maxPolarAngle={Math.PI * 0.7}
      />
      <GlobeMesh />
    </Canvas>
  )
}
